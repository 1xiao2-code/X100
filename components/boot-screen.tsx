"use client"

import { useEffect, useRef, useState } from "react"
import X100CameraArt from "@/components/x100-camera-art"

/**
 * 开场动画（Boot Screen）。
 *
 * 版式照搬 ranit.in 的加载页：顶部一行 PLAYER 1 小标、双色像素大标题、
 * 正中的像素角色、一条描边读条 + LOADING %、最下面一句 tagline。
 *
 * 两处「本地化」：
 *   1. 角色不是新画的像素小人，而是直接复用站里的桌宠相机
 *      （components/x100-camera-art.tsx），保证开场和桌宠是同一只。
 *   2. 配色从参考站的绿/橙换成 X100 的青/品红霓虹，底仍是深空蓝黑。
 *
 * 读满 → 停 320ms → 整屏从下往上分 6 格收掉（steps 保留像素感），
 * 露出后面的页面。读条期间点击 / 按键可直接跳过（这次点击也会顺手
 * 解锁背景音乐，见 chiptune-bgm）。
 */

type Phase = "loading" | "hold" | "exit" | "gone"

const BOOT_MS = 1900
const HOLD_MS = 320
const EXIT_MS = 600

export default function BootScreen() {
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<Phase>("loading")
  const frame = useRef<number | null>(null)
  const timers = useRef<number[]>([])

  // 读条：0 → 100，easeInOutCubic（两头慢中间快，有呼吸感）。
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const duration = reduce ? 420 : BOOT_MS
    const hold = reduce ? 60 : HOLD_MS

    const startRef = { current: null as number | null }

    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now
      const ratio = Math.min(1, (now - startRef.current) / duration)
      const eased = ratio < 0.5 ? 4 * ratio * ratio * ratio : 1 - Math.pow(-2 * ratio + 2, 3) / 2
      setProgress(Math.round(eased * 100))
      if (ratio < 1) {
        frame.current = window.requestAnimationFrame(tick)
        return
      }
      setProgress(100)
      setPhase("hold")
      timers.current.push(window.setTimeout(() => setPhase("exit"), hold))
    }

    frame.current = window.requestAnimationFrame(tick)
    return () => {
      if (frame.current) window.cancelAnimationFrame(frame.current)
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
    }
  }, [])

  // 收屏动画结束后把整层摘掉，别挡着后面的点击。
  useEffect(() => {
    if (phase !== "exit") return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const id = window.setTimeout(() => setPhase("gone"), reduce ? 240 : EXIT_MS)
    return () => window.clearTimeout(id)
  }, [phase])

  // 开机期间锁住页面滚动；依赖 phase 而不是卸载，原因同旧版：
  // 组件是 return null 而不是卸载。
  useEffect(() => {
    if (phase === "gone") return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [phase])

  // 读条期间点击 / 按键：跳过开场。
  useEffect(() => {
    if (phase !== "loading" && phase !== "hold") return
    const skip = () => {
      if (frame.current) {
        window.cancelAnimationFrame(frame.current)
        frame.current = null
      }
      timers.current.forEach((id) => window.clearTimeout(id))
      timers.current = []
      setProgress(100)
      setPhase("exit")
    }
    window.addEventListener("pointerdown", skip, true)
    window.addEventListener("keydown", skip, true)
    return () => {
      window.removeEventListener("pointerdown", skip, true)
      window.removeEventListener("keydown", skip, true)
    }
  }, [phase])

  if (phase === "gone") return null

  const done = progress >= 100

  return (
    <div
      className={`boot-screen ${phase === "exit" ? "boot-screen--exit" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="X100 正在启动"
    >
      <div className="boot-screen__glow" aria-hidden="true" />
      <div className="boot-screen__grid" aria-hidden="true" />
      <div className="boot-screen__scan" aria-hidden="true" />

      <div className="boot-screen__inner">
        <p className="boot-screen__caption">PLAYER 1 · X100.EXE</p>

        <p className="boot-screen__title" aria-label="X100.EXE">
          <span className="boot-screen__title-main">X100</span>
          <span className="boot-screen__title-sub">.EXE</span>
        </p>

        {/* 站里的桌宠相机，原样搬来当读条主角 */}
        <div className={`boot-pet ${done ? "boot-pet--ready" : ""}`} aria-hidden="true">
          <span className="boot-pet__shadow" />
          <X100CameraArt flash={0} />
        </div>

        <div className="boot-progress">
          <div className="boot-bar" aria-hidden="true">
            <div className="boot-bar__fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="boot-progress__text">
            LOADING <span className="boot-progress__num">{progress}%</span>
          </p>
        </div>

        <p className="boot-screen__tagline">no clicks, no buttons. just pixels.</p>
      </div>
    </div>
  )
}
