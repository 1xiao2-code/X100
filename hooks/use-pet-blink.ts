"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * 取景器那只眼睛的眨眼。
 *
 * 单独成一个 hook，是因为它被三个地方调用：随机卖萌里的 blink 动作、
 * 桌面静止 30 秒后的「抬头」、以及整点色温切换。以前这些逻辑都塞在
 * 桌宠主组件的闭包里，想复用只能再写一遍。
 *
 * 单次眨眼 130ms；double 时过 190ms 再补一次，观感上像「愣了一下又回神」。
 */
export function usePetBlink() {
  const [blinking, setBlinking] = useState(false)
  const timer = useRef<number | null>(null)

  const blink = useCallback((double = false) => {
    if (timer.current) window.clearTimeout(timer.current)
    setBlinking(true)

    timer.current = window.setTimeout(() => {
      setBlinking(false)
      if (!double) return

      timer.current = window.setTimeout(() => {
        setBlinking(true)
        timer.current = window.setTimeout(() => setBlinking(false), 150)
      }, 190)
    }, 130)
  }, [])

  // 卸载时清掉挂起的定时器，否则组件没了还会 setState
  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  return { blinking, blink }
}
