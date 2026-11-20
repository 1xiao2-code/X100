"use client"

import { useEffect, useRef, useState } from "react"

/**
 * 开机启动界面（Boot Screen）。
 *
 * 灵感来自那段「logo 卡片」：logo 居中、四周描边、底部一行小字，
 * hover 时 logo 向右展开、描边回正、文字浮现。这里不靠 hover，而是把
 * 它翻成一段自动播放的开机序列——页面加载完成后读条，读满即淡出，
 * 把站台交给后面的内容。
 *
 * 视觉走全站的暗色霓虹赛博像素风：深空蓝黑底 + 网格 + 扫描线，
 * 青/品红/绿三色霓虹，直角硬边，Silkscreen 像素字。像素相机是手绘 SVG，
 * 复用桌宠的配色语言（银顶盖 + 黑机身 + 青色取景器眼睛），不引入新风格。
 */

const BOOT_MS = 1400

// 进度从 0 一路逼近 100，越到后面越慢，制造「正在载入」的阻尼感。
const STEPS = [0, 12, 24, 38, 51, 64, 76, 86, 94, 100]
const STEP_MS = BOOT_MS / STEPS.length

// 开机时随进度逐格刷出的状态文案（像素风终端口吻）。
const STATUS = [
  "INITIALIZING",
  "LOADING FILM",
  "METERING LIGHT",
  "LENS CHECK",
  "READY",
]

export default function BootScreen() {
  const [progress, setProgress] = useState(0)
  const [closing, setClosing] = useState(false)
  const [gone, setGone] = useState(false)
  const frame = useRef<number | null>(null)
  const start = useRef<number | null>(null)
  const done = useRef(false)

  useEffect(() => {
    const tick = (now: number) => {
      if (start.current === null) start.current = now
      const t = now - start.current
      const ratio = Math.min(1, t / BOOT_MS)
      // easeInOutCubic：两头慢、中间快，读条有呼吸感。
      const eased = ratio < 0.5 ? 4 * ratio * ratio * ratio : 1 - Math.pow(-2 * ratio + 2, 3) / 2
      setProgress(Math.round(eased * 100))

      if (ratio < 1) {
        frame.current = window.requestAnimationFrame(tick)
      } else if (!done.current) {
        done.current = true
        setProgress(100)
        // 读满后停一拍，让「READY」被看到，再淡出。
        window.setTimeout(() => setClosing(true), 220)
      }
    }
    frame.current = window.requestAnimationFrame(tick)
    return () => {
      if (frame.current) window.cancelAnimationFrame(frame.current)
    }
  }, [])

  // 淡出动画结束后，把整层从 DOM 里摘掉，避免挡住后面的内容。
  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(() => setGone(true), 520)
    return () => window.clearTimeout(timer)
  }, [closing])

  // 开机期间锁住页面滚动，防止底下内容在遮罩后偷偷滑动。
  // 关键：依赖 `gone`。组件在 gone 后是 return null（不是卸载），
  // 所以不能在卸载时才恢复——那会让 body 的 overflow 永远锁在 hidden。
  useEffect(() => {
    if (gone) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [gone])

  if (gone) return null

  const status = STATUS[Math.min(STATUS.length - 1, Math.floor((progress / 100) * STATUS.length))]
  const pct = `${progress}%`

  return (
    <div
      className={`boot-screen ${closing ? "boot-screen--closing" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="正在载入 X100 摄影作品集"
    >
      <div className="boot-screen__grid" aria-hidden="true" />
      <div className="boot-screen__scan" aria-hidden="true" />

      <div className="boot-screen__center">
        {/* 相机 LOGO 卡片：保留原设计的「卡片 + 描边框」结构 */}
        <div className="boot-card">
          <span className="boot-card__border" aria-hidden="true" />

          <div className="boot-card__logo">
            {/* 手绘像素相机：银顶盖 + 黑机身 + 青色取景器眼睛 */}
            <svg
              className="boot-card__camera"
              viewBox="0 0 72 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="boot-silver" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f0f2f5" />
                  <stop offset="0.45" stopColor="#c9cdd4" />
                  <stop offset="1" stopColor="#9aa0a8" />
                </linearGradient>
                <linearGradient id="boot-leather" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#282830" />
                  <stop offset="1" stopColor="#111115" />
                </linearGradient>
                <radialGradient id="boot-glass" cx="0.36" cy="0.3" r="0.8">
                  <stop offset="0" stopColor="#43536a" />
                  <stop offset="0.55" stopColor="#141b26" />
                  <stop offset="1" stopColor="#06080c" />
                </radialGradient>
              </defs>

              <g className="boot-card__camera-body">
                <rect
                  x="3.5"
                  y="25.5"
                  width="65"
                  height="34"
                  rx="5.5"
                  fill="url(#boot-leather)"
                  stroke="var(--boot-accent)"
                  strokeWidth="1"
                />
                <rect
                  x="3.5"
                  y="17.5"
                  width="65"
                  height="10.5"
                  rx="3.2"
                  fill="url(#boot-silver)"
                  stroke="#7b8189"
                  strokeWidth="0.6"
                />
                <rect x="40.5" y="14.4" width="13" height="4.4" rx="1.1" fill="#7c8289" />
                <rect x="43" y="15.4" width="8" height="2.4" rx="0.7" fill="#33373d" />
                <circle cx="66.6" cy="24.4" r="1.3" fill="var(--boot-accent)" />

                <g transform="translate(0 -1.7)">
                  <circle cx="31.5" cy="43.8" r="15.3" fill="#15151a" stroke="#8b9199" strokeWidth="1" />
                  <circle cx="31.5" cy="43.8" r="11.7" stroke="#41454d" strokeWidth="1.7" strokeDasharray="2.4 1.6" />
                  <circle cx="31.5" cy="43.8" r="8.7" fill="url(#boot-glass)" />
                  <path d="M25.8 39.6a7.2 7.2 0 0 1 4.6-3.1" stroke="#e9f3ff" strokeOpacity="0.5" strokeWidth="1.1" strokeLinecap="round" />
                </g>

                <rect x="48.8" y="30.6" width="14.4" height="9.8" rx="1.7" fill="#0a0a0f" stroke="#4d525a" strokeWidth="0.7" />
                <circle className="boot-card__pupil" cx="56" cy="35.5" r="2.6" fill="var(--boot-accent)" />
              </g>
            </svg>
          </div>

          <span className="boot-card__brand">X100</span>
          <span className="boot-card__tagline">摄影作品集</span>
        </div>

        {/* 底部：状态文字 + 像素进度条 */}
        <div className="boot-status">
          <div className="boot-status__row">
            <span className="boot-status__label">{status}</span>
            <span className="boot-status__pct">{pct}</span>
          </div>
          <div className="boot-bar" aria-hidden="true">
            <div className="boot-bar__fill" style={{ width: pct }} />
          </div>
        </div>
      </div>
    </div>
  )
}
