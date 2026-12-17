"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * 桌宠在屏幕上的位置：初始落点、拖动、窗口缩放钳制、位置记忆。
 *
 * 抽出来的理由：这部分和「相机长什么样」「眼睛看哪里」完全无关，
 * 却占了主组件里一百多行和一个 useRef 全家桶。
 *
 * 位置同时存在 ref 和 state 里：
 *   - ref 给拖拽、行走这种每帧都要读的场景用（读 state 会拿到旧闭包）；
 *   - state 只负责触发渲染。
 */

// 手机上缩到 54：72px 的相机压在窄屏内容上像块补丁，而且拇指容易误触。
// CSS 里的 --pet-size 必须和这两个数字保持同步。
export const PET_SIZE_DESKTOP = 72
export const PET_SIZE_MOBILE = 54

/** 桌宠离屏幕边缘的最小留白。 */
export const PET_EDGE = 8

const DEFAULT_MARGIN = 28
const DRAG_SLOP = 4
const STORE_KEY = "x100-pet-pos"

export type PetPos = { left: number; top: number }

/** 当前视口下的桌宠边长。边界计算、拖拽、初始位置都用它。 */
export function petSize(): number {
  if (typeof window === "undefined") return PET_SIZE_DESKTOP
  return window.innerWidth < 768 ? PET_SIZE_MOBILE : PET_SIZE_DESKTOP
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

export function usePetPosition() {
  const posRef = useRef<PetPos | null>(null)
  const dragRef = useRef<{
    dx: number
    dy: number
    moved: boolean
    sx: number
    sy: number
  } | null>(null)

  const [pos, setPosState] = useState<PetPos | null>(null)
  const [ready, setReady] = useState(false)
  const [dragging, setDragging] = useState(false)

  const setPos = useCallback((next: PetPos) => {
    posRef.current = next
    setPosState(next)
  }, [])

  const persist = useCallback((value: PetPos) => {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(value))
    } catch {
      // 位置记忆只是锦上添花，存不了就算了
    }
  }, [])

  // 回到上次的位置，没有就停在右下角
  useEffect(() => {
    const maxLeft = window.innerWidth - petSize() - PET_EDGE
    const maxTop = window.innerHeight - petSize() - PET_EDGE

    let saved: PetPos | null = null
    try {
      const raw = window.localStorage.getItem(STORE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as PetPos
        if (typeof parsed?.left === "number" && typeof parsed?.top === "number") {
          saved = parsed
        }
      }
    } catch {
      // 存储损坏或被禁用时用默认角落
    }

    // 手机贴角更紧一点，别在窄屏中间留一大块空白
    const margin = window.innerWidth < 768 ? 16 : DEFAULT_MARGIN
    const start = saved ?? {
      left: window.innerWidth - petSize() - margin,
      top: window.innerHeight - petSize() - margin,
    }

    const valid = {
      left: clamp(start.left, PET_EDGE, maxLeft),
      top: clamp(start.top, PET_EDGE, maxTop),
    }

    posRef.current = valid
    setPosState(valid)
    setReady(true)
  }, [])

  // 窗口变小的时候把它拉回可视范围
  useEffect(() => {
    const onResize = () => {
      const current = posRef.current
      if (!current) return
      setPos({
        left: clamp(current.left, PET_EDGE, window.innerWidth - petSize() - PET_EDGE),
        top: clamp(current.top, PET_EDGE, window.innerHeight - petSize() - PET_EDGE),
      })
    }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [setPos])

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    dragRef.current = {
      dx: event.clientX - rect.left,
      dy: event.clientY - rect.top,
      moved: false,
      sx: event.clientX,
      sy: event.clientY,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }, [])

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const drag = dragRef.current
      if (!drag) return

      if (!drag.moved && Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) > DRAG_SLOP) {
        drag.moved = true
        setDragging(true)
      }
      if (!drag.moved) return

      setPos({
        left: clamp(event.clientX - drag.dx, PET_EDGE, window.innerWidth - petSize() - PET_EDGE),
        top: clamp(event.clientY - drag.dy, PET_EDGE, window.innerHeight - petSize() - PET_EDGE),
      })
    },
    [setPos],
  )

  /**
   * 松手。真正拖动过就是「摆放」，没动过就是「点击」——
   * 点击要做的事由调用方传进来，位置逻辑不关心那是什么。
   */
  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, onTap: () => void) => {
      const drag = dragRef.current
      dragRef.current = null
      setDragging(false)

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      if (!drag) return

      if (drag.moved) {
        if (posRef.current) persist(posRef.current)
        return
      }
      onTap()
    },
    [persist],
  )

  return {
    pos,
    ready,
    dragging,
    posRef,
    setPos,
    persist,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  }
}
