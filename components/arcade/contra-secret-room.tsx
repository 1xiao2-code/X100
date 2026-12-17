"use client"

import { useEffect, useRef } from "react"

/**
 * 隐藏房间：找到门的玩家看到的那间屋子。
 *
 * 从 contra-arcade.tsx 拆出来的独立一层，因为它和主机没有任何耦合——
 * 进来之前主机已经停了，出去之后才重新跑。唯一的接口是 onExit。
 *
 * 画面是 canvas 而不是直接放 <video>：源视频只有 960×544，直接铺满
 * 会被浏览器拉伸变形；这里按 contain 缩放，空白处填黑，绝不裁切。
 */
export default function ContraSecretRoom({ onExit }: { onExit: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // 整帧完整铺上去，不做裁切。降一半采样保留像素感，
  // 但画面内容一点不丢——这是玩家找到的奖励，不该只给他看个局部。
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const ctx = canvas.getContext("2d", { alpha: false })
    if (!ctx) return

    let raf = 0
    const draw = () => {
      if (video.readyState >= 2) {
        const vw = video.videoWidth || 960
        const vh = video.videoHeight || 544
        const srcRatio = vw / vh
        // contain：等比缩进画布，空白处填黑，绝不裁掉画面
        let dw = canvas.width
        let dh = dw / srcRatio
        if (dh > canvas.height) {
          dh = canvas.height
          dw = dh * srcRatio
        }
        ctx.fillStyle = "#04050a"
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(video, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh)
      }
      raf = requestAnimationFrame(draw)
    }

    video.load()
    video.play().catch(() => {
      // 自动播放被拦也不影响，画面会停在第一帧
    })
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="arcade__secret" role="dialog" aria-modal="true" aria-label="隐藏房间">
      <div className="arcade__secret-screen" aria-hidden="true">
        <canvas ref={canvasRef} width={960} height={544} />
      </div>

      {/* 源视频藏起来只给 canvas 取帧；preload=none，没人找到就不下载 */}
      <video
        ref={videoRef}
        className="arcade__secret-src"
        src="/arcade/secret-room.mp4"
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
      />

      {/* 画面上不放任何东西——没有标题、没有暗角、没有扫描线。
          只留右下角一个极小的退出口，不然就出不去了。 */}
      <button type="button" className="arcade__secret-exit" onClick={onExit}>
        Esc · 回到地面
      </button>
    </div>
  )
}
