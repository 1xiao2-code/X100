"use client"

import { useRef, useState } from "react"
import { cn } from "@/lib/utils"

interface ContactFormProps {
  className?: string
}

type Status = "idle" | "sending" | "success" | "error"

const FIELD_CLASS =
  "mt-1 block w-full border border-border bg-card text-foreground px-3 py-2 shadow-sm transition-colors focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon disabled:opacity-60"

/**
 * 留言表单。
 *
 * 提交到本站 /api/contact（见 app/api/contact/route.ts），由服务端用
 * SMTP 投到 QQ 邮箱。访客浏览器里没有任何邮箱凭据。
 *
 * 客户端只做「及时反馈」的轻校验，真正的校验在服务端 —— 前端校验能被绕过，
 * 不能当防线。
 */
export function ContactForm({ className }: ContactFormProps) {
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<{ message: string; field?: string | null } | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const sending = status === "sending"

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return

    const form = e.currentTarget
    const data = new FormData(form)
    const payload = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
      company: String(data.get("company") ?? ""),
    }

    // 轻校验：只为省一次往返，规则与后端保持一致
    if (!payload.name) return fail("请填写称呼", "name")
    if (!payload.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))
      return fail("邮箱格式看起来不对", "email")
    if (payload.message.length < 5) return fail("内容太短了，至少 5 个字", "message")

    setStatus("sending")
    setError(null)

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        message?: string
        field?: string | null
      }

      if (!res.ok || !json.ok) {
        setStatus("error")
        setError({ message: json.message ?? "没发出去，稍后再试。", field: json.field })
        return
      }

      setStatus("success")
      form.reset()
    } catch {
      setStatus("error")
      setError({ message: "网络好像断了，检查一下连接再试。" })
    }

    function fail(message: string, field: string) {
      setStatus("error")
      setError({ message, field })
    }
  }

  if (status === "success") {
    return (
      <div
        className="border-2 border-neon bg-[hsl(var(--neon)/0.06)] p-6"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-foreground">
          收到了，谢谢你的来信，我会尽快回复。
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          邮件已投递到我的邮箱，回复会送到你填写的地址。
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 border border-border px-3 py-1.5 text-xs text-foreground transition-colors hover:border-neon hover:text-neon"
        >
          再写一封
        </button>
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className={cn("space-y-6", className)} noValidate>
      {error && (
        <div
          className="border border-red-500/60 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
          role="alert"
          aria-live="assertive"
        >
          {error.message}
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-inherit">
          称呼
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          maxLength={60}
          autoComplete="name"
          disabled={sending}
          aria-invalid={error?.field === "name" || undefined}
          className={cn(FIELD_CLASS, error?.field === "name" && "border-red-500/70")}
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-inherit">
          邮箱
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          maxLength={120}
          autoComplete="email"
          disabled={sending}
          aria-invalid={error?.field === "email" || undefined}
          className={cn(FIELD_CLASS, error?.field === "email" && "border-red-500/70")}
        />
        <p className="mt-1 text-[11px] text-muted-foreground">填了才能回复到你。</p>
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-inherit">
          想说的话
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          maxLength={2000}
          disabled={sending}
          aria-invalid={error?.field === "message" || undefined}
          className={cn(FIELD_CLASS, "resize-none", error?.field === "message" && "border-red-500/70")}
        />
      </div>

      {/* 蜜罐：真人看不见（不是 display:none，某些机器人会跳过隐藏元素），
          标签也不给读屏读。填了内容后端直接丢弃。 */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="company">公司（请勿填写）</label>
        <input type="text" id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <button
          type="submit"
          disabled={sending}
          className={cn(
            "w-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[0_0_14px_-2px_hsl(var(--neon)/0.6)] transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
            sending && "cursor-not-allowed opacity-60",
          )}
        >
          {sending ? "发送中…" : "发送"}
        </button>
        <p className="mt-2 text-[11px] text-muted-foreground">
          留言会直接进我的邮箱，不会公开。
        </p>
      </div>
    </form>
  )
}
