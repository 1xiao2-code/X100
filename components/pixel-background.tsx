"use client"

import { useEffect, useRef } from "react"

/**
 * 全站背景层：动态像素星点（canvas）+ 呼吸网格（CSS）。
 *
 * 挂在 <body> 下、z-index: -1，垫在所有内容后面；透明区域会露出
 * 星点、网格与两层呼吸柔光。亮/暗主题各自一套星点颜色（监听 html
 * 的 class 变化），prefers-reduced-motion 时只画一帧静止星空。
 *
 * 顿帧联动：html 带 .x100-hitstop 时本循环不推进时间，星点与流星
 * 会一起停住 80ms，和前景的 CSS 动画同步冻结。
 */

type Star = {
  x: number
  y: number
  size: number
  speed: number
  phase: number
  drift: number
  color: number
  base: number
  step: number
}

type ShootingStar = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
}

export default function PixelBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const root = document.documentElement
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reduce = reduceQuery.matches

    let w = 0
    let h = 0
    let stars: Star[] = []
    let palette: string[] = []
    let alphaScale = 1
    let shooting: ShootingStar | null = null
    let nextShoot = 0
    let time = 0
    let last = 0
    let raf = 0
    let resizeRaf = 0

    const rand = (min: number, max: number) => min + Math.random() * (max - min)

    // CSS 变量是空格语法（`187 100% 52%`），转成逗号语法兼容老浏览器
    const toHsl = (raw: string) => `hsl(${raw.trim().split(/\s+/).join(", ")})`

    const buildPalette = () => {
      const dark = root.classList.contains("dark")
      const cs = getComputedStyle(root)
      const neon = cs.getPropertyValue("--neon").trim() || "187 100% 52%"
      const neon2 = cs.getPropertyValue("--neon-2").trim() || "300 90% 60%"
      const neon3 = cs.getPropertyValue("--neon-3").trim() || "160 90% 34%"
      // 主色青 → 辅色品红/绿（少量）→ 冷白（亮色主题下换成深青）
      palette = dark
        ? [toHsl(neon), toHsl(neon2), toHsl(neon3), "#dff5ff"]
        : [toHsl(neon), toHsl(neon2), toHsl(neon3), "#0b4c5c"]
      alphaScale = dark ? 1 : 0.5
    }

    const seed = () => {
      const count = Math.max(42, Math.min(150, Math.round((w * h) / 12000)))
      stars = Array.from({ length: count }, () => {
        const r = Math.random()
        const size = r > 0.88 ? 3 : r > 0.55 ? 2 : 1
        return {
          x: Math.floor(Math.random() * w),
          y: Math.floor(Math.random() * h),
          size,
          speed: rand(0.5, 2.1),
          phase: rand(0, Math.PI * 2),
          drift: rand(0.6, 2.6) * (size === 1 ? 0.6 : size === 2 ? 1 : 1.5),
          // 多数是青色，约 14% 品红/绿，最小的星点里偶有冷白
          color: size === 3 ? 3 : Math.random() < 0.14 ? 1 + Math.floor(Math.random() * 2) : 0,
          base: size === 1 ? rand(0.35, 0.7) : rand(0.6, 1),
          step: size === 1 ? 4 : 3,
        }
      })
      nextShoot = time + rand(6, 12)
    }

    const drawStar = (s: Star, t: number) => {
      // 正弦闪烁再量化到 3~4 档：像素游戏的「跳闪」而不是平滑呼吸
      const wave = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase)
      const q = Math.round(wave * s.step) / s.step
      ctx.globalAlpha = Math.max(0, Math.min(1, s.base * (0.25 + 0.75 * q) * alphaScale))
      ctx.fillStyle = palette[s.color]
      const y = ((s.y + t * s.drift) % (h + 8)) - 4
      ctx.fillRect(s.x, Math.floor(y), s.size, s.size)
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      for (const s of stars) drawStar(s, time)

      // 偶尔划过一颗像素流星：一条 5 格的方块尾巴
      if (shooting) {
        const fade = Math.max(0, shooting.life / shooting.max)
        const tail = 5
        ctx.fillStyle = palette[3]
        for (let i = 0; i < tail; i++) {
          const px = shooting.x - shooting.vx * i * 0.022
          const py = shooting.y - shooting.vy * i * 0.022
          ctx.globalAlpha = (1 - i / tail) * fade * 0.9 * alphaScale
          ctx.fillRect(Math.floor(px), Math.floor(py), shooting.size, shooting.size)
        }
      }
      ctx.globalAlpha = 1
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      // 顿帧：全局冻结期间时间不前进，星空停在同一帧
      if (!root.classList.contains("x100-hitstop")) {
        time += dt
        if (shooting) {
          shooting.x += shooting.vx * dt
          shooting.y += shooting.vy * dt
          shooting.life -= dt
          if (shooting.life <= 0) shooting = null
        } else if (time >= nextShoot) {
          shooting = {
            x: rand(w * 0.55, w),
            y: rand(0, h * 0.3),
            vx: rand(-420, -280),
            vy: rand(140, 200),
            life: 0.7,
            max: 0.7,
            size: 2,
          }
          nextShoot = time + rand(6, 13)
        }
      }

      draw()
      raf = window.requestAnimationFrame(frame)
    }

    const start = () => {
      window.cancelAnimationFrame(raf)
      if (reduce) {
        draw()
        return
      }
      last = performance.now()
      raf = window.requestAnimationFrame(frame)
    }

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seed()
      if (reduce) draw()
    }

    buildPalette()
    resize()
    start()

    // 主题切换（next-themes 改 html 的 class）→ 重算星点颜色
    const observer = new MutationObserver(() => {
      buildPalette()
      if (reduce) draw()
    })
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })

    const onResize = () => {
      window.cancelAnimationFrame(resizeRaf)
      resizeRaf = window.requestAnimationFrame(resize)
    }
    window.addEventListener("resize", onResize)

    const onChangeReduce = () => {
      reduce = reduceQuery.matches
      start()
    }
    reduceQuery.addEventListener("change", onChangeReduce)

    return () => {
      window.cancelAnimationFrame(raf)
      window.cancelAnimationFrame(resizeRaf)
      window.removeEventListener("resize", onResize)
      reduceQuery.removeEventListener("change", onChangeReduce)
      observer.disconnect()
    }
  }, [])

  return (
    <div className="x100-bg" aria-hidden="true">
      <div className="x100-bg__glow" />
      <canvas ref={canvasRef} className="x100-bg__stars" />
      <div className="x100-bg__grid" />
      <div className="x100-bg__scan" />
    </div>
  )
}
