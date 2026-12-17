"use client"

import { useEffect, useRef } from "react"

/**
 * 顿帧（hit-stop）+ 硬切白闪 + 像素冲击屑 + 震屏 + 打击音。
 *
 * 每次按到「可互动」的元素（按钮、链接、role=button、.clickable、
 * 或显式标了 data-hitstop 的元素），以点击点为中心同时触发：
 *   1. <html> 加 .x100-hitstop 共 80ms —— 所有 CSS 动画停在当前帧，
 *      PixelBackground 的星空也读这个类一起停；
 *   2. 白闪层按「帧」硬切：满闪 → 半闪 → 余辉 → 全灭（约 140ms），
 *      不做平滑淡出，才有像素游戏里「打中一帧」的脆感；
 *   3. 点击点迸出像素方块屑 + 一个像素方框冲击环；
 *   4. 整屏震三下：背景层抖 7~11px、<main> 用相对定位再抖 5~7px
 *      （约 130ms；click 时才抖内容，避免按下期间元素被震走导致 click 落空）；
 *   5. 一声 70ms 的芯片打击音（不加载音频文件，静音跟随 SND 开关）；
 *   6. 手持设备上同时触发系统震动 navigator.vibrate（桌面浏览器静默忽略）。
 *
 * 排除：桌宠本体（拖拽不该每动一下都闪，按钮上标了 data-no-hitstop）、
 * 魂斗罗街机整块（.arcade 标了 data-no-hitstop，游戏内不冻结不闪）、
 * 开场动画层、禁用的按钮。
 * prefers-reduced-motion 下不关闭（系统关闭窗口动画的用户也要有反馈），
 * 只把闪的强度、抖动幅度和碎屑数量减半。
 */

const FREEZE_MS = 80
const FLASH_MS = 120
const SHAKE_MS = 130
const SPARK_MS = 240
const MUTE_KEY = "x100:bgm-muted"

const SELECTOR = [
  "button",
  "a[href]",
  '[role="button"]',
  'input[type="submit"]',
  'input[type="button"]',
  ".clickable",
  "[data-hitstop]",
].join(",")

const SPARK_COLORS = ["#ffffff", "#22d3ee", "#ff2ee6", "#ffe14d"]

// 打击音：方波急速下滑 + 一小撮高通噪声，单例 AudioContext 按需创建
let hitCtx: AudioContext | null = null
function playHitSound() {
  try {
    if (window.localStorage.getItem(MUTE_KEY) === "1") return
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    hitCtx ??= new Ctor()
    if (hitCtx.state === "suspended") void hitCtx.resume()
    const ctx = hitCtx
    const t = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "square"
    osc.frequency.setValueAtTime(640, t)
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.065)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.1)

    const len = Math.floor(ctx.sampleRate * 0.045)
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    const hp = ctx.createBiquadFilter()
    hp.type = "highpass"
    hp.frequency.value = 1100
    const ng = ctx.createGain()
    ng.gain.value = 0.07
    noise.connect(hp).connect(ng).connect(ctx.destination)
    noise.start(t)
  } catch {
    /* 音频失败不影响视觉反馈 */
  }
}

// 手持设备系统震动：桌面浏览器没有 navigator.vibrate，静默跳过
function vibrate(reduce: boolean) {
  try {
    navigator.vibrate?.(reduce ? 12 : [14, 26, 30])
  } catch {
    /* 不支持或被策略拦截时忽略 */
  }
}

export default function HitStop() {
  const flashRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    const flash = flashRef.current
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sparks = new Set<HTMLElement>()
    let freezeTimer = 0
    let flashAnim: Animation | null = null
    let shakeAnim: Animation | null = null
    let contentAnim: Animation | null = null

    const addSpark = (el: HTMLElement, anim: Animation, life: number) => {
      document.body.appendChild(el)
      sparks.add(el)
      const done = () => {
        el.remove()
        sparks.delete(el)
      }
      anim.onfinish = done
      window.setTimeout(done, life)
    }

    const burst = (x: number, y: number, reduce: boolean) => {
      const count = reduce ? 9 : 14
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4
        const dist = (reduce ? 0.8 : 1) * (26 + Math.random() * 36)
        const dx = Math.cos(angle) * dist
        const dy = Math.sin(angle) * dist
        const size = i % 3 === 0 ? 10 : i % 2 === 0 ? 8 : 6
        const el = document.createElement("span")
        el.className = "x100-spark"
        el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${SPARK_COLORS[i % SPARK_COLORS.length]}`
        const anim = el.animate(
          [
            { transform: "translate(-50%, -50%) scale(1.4)", opacity: 1, offset: 0 },
            { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.55}px)) scale(1)`, opacity: 1, offset: 0.42 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.35)`, opacity: 0, offset: 1 },
          ],
          { duration: SPARK_MS, easing: "steps(4, end)", fill: "forwards" }
        )
        addSpark(el, anim, SPARK_MS + 80)
      }

      // 像素方框冲击环
      const ring = document.createElement("span")
      ring.className = "x100-spark x100-spark--ring"
      ring.style.cssText = `left:${x}px;top:${y}px`
      const ringAnim = ring.animate(
        [
          { transform: "translate(-50%, -50%) scale(0.5)", opacity: 1 },
          { transform: `translate(-50%, -50%) scale(${reduce ? 1.9 : 2.7})`, opacity: 0 },
        ],
        { duration: 190, easing: "steps(3, end)", fill: "forwards" }
      )
      addSpark(ring, ringAnim, 280)
    }

    const jolt = (reduce: boolean) => {
      // 抖的是背后的星空/网格层，不是 <main>。
      // 之前给 <main> 加 transform 时，它里面所有 position: fixed 的元素
      // （首页的 ContainerScale、照片灯箱）会把定位基准换成 main，
      // 滚到一定位置后点按钮的瞬间整个区块瞬移走，mouseup 落空 → 只剩特效不触发。
      // 背景层 fixed + pointer-events: none，怎么抖都不影响命中。
      const bg = document.querySelector(".x100-bg")
      if (!bg) return
      shakeAnim?.cancel()
      const d = reduce ? 6 : 11
      shakeAnim = bg.animate(
        [
          { transform: "translate(0, 0)" },
          { transform: `translate(0, ${d}px)`, offset: 0.2 },
          { transform: `translate(${-d}px, ${-d * 0.6}px)`, offset: 0.45 },
          { transform: `translate(${d * 0.6}px, ${d * 0.4}px)`, offset: 0.7 },
          { transform: "translate(0, 0)" },
        ],
        { duration: SHAKE_MS, easing: "steps(4, end)", fill: "none" }
      )
    }

    // 内容震屏：只在 click 事件（指针抬起后）才抖 <main>，用相对定位 left/top，
    // 不用 transform —— transform 会把 main 里所有 position: fixed 的元素
    // （首页固定标题、照片灯箱）拽成相对 main 定位，滚动后一点就瞬移。
    // 相对定位不影响固定元素基准，且 click 已派发完毕，不会再把按钮震跑。
    const joltContent = (reduce: boolean) => {
      const main = document.querySelector("main")
      if (!main) return
      contentAnim?.cancel()
      const d = reduce ? 4 : 7
      contentAnim = main.animate(
        [
          { left: "0px", top: "0px" },
          { left: `${d}px`, top: `${-d * 0.65}px`, offset: 0.2 },
          { left: `${-d}px`, top: `${d * 0.65}px`, offset: 0.45 },
          { left: `${d * 0.65}px`, top: `${d * 0.45}px`, offset: 0.7 },
          { left: "0px", top: "0px" },
        ],
        { duration: SHAKE_MS, easing: "steps(4, end)", fill: "none" }
      )
    }

    const trigger = (x: number, y: number) => {
      const reduce = reduceQuery.matches
      const peak = reduce ? 0.8 : 1

      root.classList.add("x100-hitstop")
      window.clearTimeout(freezeTimer)
      freezeTimer = window.setTimeout(() => root.classList.remove("x100-hitstop"), FREEZE_MS)

      if (flash) {
        flashAnim?.cancel()
        // 硬切帧：满闪约 34ms（约 2 帧）→ 半闪约 32ms → 余辉 → 全灭，不做平滑淡出
        flashAnim = flash.animate(
          [
            { opacity: peak, offset: 0 },
            { opacity: peak, offset: 0.28 },
            { opacity: peak * 0.42, offset: 0.28 },
            { opacity: peak * 0.42, offset: 0.55 },
            { opacity: peak * 0.12, offset: 0.55 },
            { opacity: peak * 0.12, offset: 0.76 },
            { opacity: 0, offset: 0.76 },
            { opacity: 0, offset: 1 },
          ],
          { duration: FLASH_MS, easing: "linear", fill: "none" }
        )
      }

      burst(x, y, reduce)
      jolt(reduce)
      playHitSound()
      vibrate(reduce)
    }

    const resolveHit = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null
      const hit = target.closest(SELECTOR)
      if (!hit) return null
      if (hit.closest("[data-no-hitstop], .boot-screen")) return null
      if ((hit as HTMLButtonElement).disabled) return null
      return hit
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return
      if (!resolveHit(event.target)) return
      trigger(event.clientX, event.clientY)
    }

    // 内容震屏放在 click 阶段：此时按钮/链接的点击已派发，位移不会再打断点击。
    const onClick = (event: MouseEvent) => {
      if (!resolveHit(event.target)) return
      joltContent(reduceQuery.matches)
    }

    document.addEventListener("pointerdown", onPointerDown, true)
    document.addEventListener("click", onClick)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true)
      document.removeEventListener("click", onClick)
      window.clearTimeout(freezeTimer)
      root.classList.remove("x100-hitstop")
      flashAnim?.cancel()
      shakeAnim?.cancel()
      contentAnim?.cancel()
      sparks.forEach((el) => el.remove())
      sparks.clear()
    }
  }, [])

  return <div ref={flashRef} className="x100-hitflash" aria-hidden="true" />
}
