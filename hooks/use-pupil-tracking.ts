"use client"

import { useEffect } from "react"

/**
 * 瞳孔跟随鼠标。
 *
 * 取景器窗口在机身 57/72 宽、33/72 高的位置，所以视线中心要按这个
 * 比例算，而不是用元素中心——差这十几个像素，眼睛看起来就是「瞪着
 * 别处」。
 *
 * 注意力随距离衰减：鼠标在半个屏幕外时它只是待着，靠近了才看过来。
 * 这个状态变化才是它显得「活着」的原因，而不是瞳孔一直在动。
 */

/** 三十秒不动，就抬头看看天。 */
const IDLE_MS = 30_000

interface UsePupilTrackingOptions {
  ready: boolean
  targetRef: React.RefObject<HTMLElement | null>
  /** 抬头的时候顺手眨两下 */
  onLookUp: () => void
}

export function usePupilTracking({ ready, targetRef, onLookUp }: UsePupilTrackingOptions) {
  // onLookUp 通常是内联箭头函数，用 effect 依赖它会每帧重绑监听
  useEffect(() => {
    if (!ready) return
    const el = targetRef.current
    if (!el) return

    let idleTimer: number | null = null
    let frame = 0
    let pointer: { x: number; y: number } | null = null

    const lookUp = () => {
      el.style.setProperty("--pupil-x", "0px")
      el.style.setProperty("--pupil-y", "-1.7px")
      el.style.setProperty("--lean", "0deg")
      onLookUp()
    }

    const apply = () => {
      frame = 0
      if (!pointer) return

      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width * (57 / 72)
      const cy = rect.top + rect.height * (33 / 72)

      const dx = pointer.x - cx
      const dy = pointer.y - cy
      const distance = Math.hypot(dx, dy) || 1

      const reach = Math.min(Math.max(1 - Math.max(0, distance - 120) / 320, 0), 1)
      const offset = 2.4 * reach

      el.style.setProperty("--pupil-x", `${(dx / distance) * offset}px`)
      el.style.setProperty("--pupil-y", `${(dy / distance) * offset}px`)
      el.style.setProperty(
        "--lean",
        `${Math.min(Math.max(dx / 900, -1.1), 1.1) * reach}deg`,
      )
    }

    const onMove = (event: MouseEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      if (!frame) frame = window.requestAnimationFrame(apply)
      if (idleTimer) window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(lookUp, IDLE_MS)
    }

    window.addEventListener("mousemove", onMove, { passive: true })
    idleTimer = window.setTimeout(lookUp, IDLE_MS)

    return () => {
      window.removeEventListener("mousemove", onMove)
      if (frame) window.cancelAnimationFrame(frame)
      if (idleTimer) window.clearTimeout(idleTimer)
    }
    // onLookUp 故意不进依赖：它只影响「抬头时眨不眨眼」，换一份实现
    // 没必要把整个鼠标监听拆了重建。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, targetRef])
}
