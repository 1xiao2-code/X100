import { NextResponse } from "next/server"
import nodemailer from "nodemailer"
import { z } from "zod"

/**
 * 留言表单的后端投递口。
 *
 * 链路：contact-form.tsx → POST /api/contact → smtp.qq.com → 你的 QQ 邮箱。
 * 访客全程不接触 QQ 邮箱地址，也不接触授权码 —— 授权码只在服务端 env 里。
 *
 * 为什么要自建这层，而不是继续用 Formspree：
 * 1. formspree.io 在国内访问不稳，访客提交失败会以为是网站坏了；
 * 2. 免费额度 50 封/月，超出直接丢件，不报错；
 * 3. 自建只依赖 smtp.qq.com（国内、稳定），且能把留言格式整理好再发给你。
 */

// 必须跑在 Node runtime：nodemailer 需要 net/tls，Edge 里没有。
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const schema = z.object({
  name: z
    .string({ required_error: "请填写称呼" })
    .trim()
    .min(1, "请填写称呼")
    .max(60, "称呼太长，60 字以内"),
  email: z
    .string({ required_error: "请填写邮箱" })
    .trim()
    .min(1, "请填写邮箱")
    .max(120, "邮箱太长")
    .email("邮箱格式看起来不对"),
  message: z
    .string({ required_error: "请填写内容" })
    .trim()
    .min(5, "内容太短了，至少 5 个字")
    .max(2000, "内容太长，2000 字以内"),
  // 蜜罐字段：真人看不见，机器人会填。填了就当垃圾邮件丢掉，但仍然回成功。
  company: z.string().max(0).optional(),
})

/** 简易限流：同一 IP 10 分钟内最多 3 封。单机内存计数，够挡住手贱和脚本。 */
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT = 3
const hits = new Map<string, number[]>()

function overLimit(ip: string) {
  const now = Date.now()
  const list = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  if (list.length >= RATE_LIMIT) {
    hits.set(ip, list)
    return true
  }
  list.push(now)
  hits.set(ip, list)
  // 顺手清理，避免 Map 无限增长
  if (hits.size > 500) {
    for (const [key, times] of hits) {
      if (!times.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(key)
    }
  }
  return false
}

function escapeHtml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function formatTime(d: Date) {
  // 固定东八区，避免部署在海外时邮件里显示 UTC 时间让人对不上。
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d)
}

export async function POST(req: Request) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json(
      { ok: false, code: "BAD_JSON", message: "提交格式不对。" },
      { status: 400 },
    )
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID",
        message: first?.message ?? "内容有问题，检查一下。",
        field: first?.path?.[0] ?? null,
      },
      { status: 400 },
    )
  }

  const { name, email, message, company } = parsed.data

  // 蜜罐命中：不回错误，免得机器人改策略，直接当成功处理。
  if (company) {
    return NextResponse.json({ ok: true })
  }

  // 限流放在校验之后：填错邮箱不该消耗配额，否则真人改两遍就被锁。
  // 只有「通过校验、真要发信」的提交才计数。
  if (overLimit(ip)) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", message: "留言太频繁了，歇一会儿再试。" },
      { status: 429 },
    )
  }

  const sentAt = formatTime(new Date())
  const user = process.env.QQ_MAIL_USER?.trim()
  const pass = process.env.QQ_MAIL_PASS?.trim()
  const to = (process.env.CONTACT_TO || user || "").trim()
  const dryRun = process.env.CONTACT_DRY_RUN === "1"

  // 干跑模式：只打日志，不连 SMTP。用于没配授权码时验证整条链路。
  if (dryRun) {
    console.log("[contact] dry-run 收到留言", { name, email, message, ip, sentAt })
    return NextResponse.json({ ok: true, dryRun: true })
  }

  if (!user || !pass || !to) {
    console.error("[contact] 邮件服务未配置：缺少 QQ_MAIL_USER / QQ_MAIL_PASS / CONTACT_TO")
    return NextResponse.json(
      {
        ok: false,
        code: "MAIL_NOT_CONFIGURED",
        message: "站点的邮件服务还没配好，暂时收不到留言。可以直接发邮件给我。",
      },
      { status: 500 },
    )
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.qq.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    // 首次连接握手超时给足，手机网络部署环境偶发慢
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  })

  const safeName = escapeHtml(name)
  const safeEmail = escapeHtml(email)
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br />")

  try {
    const info = await transporter.sendMail({
      // QQ 要求 From 与登录账号一致，否则会被拒
      from: `"X100 留言板" <${user}>`,
      to,
      // 直接点「回复」就能回到访客邮箱，不用手动复制
      replyTo: `"${name}" <${email}>`,
      subject: `[X100 留言] ${name} — ${sentAt}`,
      text: [
        `称呼：${name}`,
        `邮箱：${email}`,
        `时间：${sentAt}`,
        "",
        "内容：",
        message,
        "",
        "— 来自 x100.art 的留言表单",
      ].join("\n"),
      html: `
        <div style="font-family:-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;font-size:14px;line-height:1.7;color:#1a1a1a;max-width:560px">
          <div style="border-left:3px solid #14b8a6;padding-left:12px;margin-bottom:18px">
            <div style="font-size:16px;font-weight:600">新的留言</div>
            <div style="color:#666;font-size:12px">${sentAt} · x100.art</div>
          </div>
          <table style="border-collapse:collapse;font-size:14px">
            <tr><td style="padding:3px 12px 3px 0;color:#666">称呼</td><td style="padding:3px 0">${safeName}</td></tr>
            <tr><td style="padding:3px 12px 3px 0;color:#666">邮箱</td><td style="padding:3px 0"><a href="mailto:${safeEmail}" style="color:#0d9488">${safeEmail}</a></td></tr>
          </table>
          <div style="margin:18px 0;padding:14px 16px;background:#f6f7f7;border:1px solid #e5e7eb;white-space:normal">${safeMessage}</div>
          <div style="color:#999;font-size:12px">直接回复这封邮件即可回给留言者。</div>
        </div>
      `,
    })
    console.log("[contact] 已投递", info.messageId)
    return NextResponse.json({ ok: true })
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.error("[contact] 投递失败", detail)
    return NextResponse.json(
      {
        ok: false,
        code: "SEND_FAILED",
        message: "发送没成功，可能是网络或邮箱授权出了问题，稍后再试或直接发邮件。",
      },
      { status: 502 },
    )
  }
}
