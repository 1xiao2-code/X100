"use client"

import { useEffect, useRef, useState } from "react"
import { clamp, petSize, PET_EDGE, type PetPos } from "./use-pet-position"

/**
 * 方向键 / WASD 让它沿屏幕地面走起来，按住 Shift 是快跑。
 *
 * 抽出来的理由和位置一样：这是一套独立的状态机（按键集合 → 每帧位移），
 * 和渲染没关系。行走状态放 ref 里，因为它每帧都在变，走 state 会让整棵树
 * 一秒重渲染六十次；state 只在「开始走 / 停下」两个瞬间翻一次。
 */

/** 像素/秒。320 大约一秒走过四个桌宠身位。 */
const WALK_SPEED = 320
const RUN_MULTIPLIER = 1.9

/** 每个键对应的位移向量。方向键之外还认 WASD——访客里玩 MC 的比例不低。 */
const DIR_KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  w: [0, -1],
  s: [0, 1],
}

function normalizeKey(raw: string): string | null {
  if (raw.startsWith("Arrow")) return raw in DIR_KEYS ? raw : null
  if (raw.length !== 1) return null
  const lower = raw.toLowerCase()
  return lower in DIR_KEYS ? lower : null
}

interface UsePetWalkOptions {
  ready: boolean
  /**
   * 行走状态由调用方持有：卖萌逻辑也要读它（走路时不插播动作），
   * 两边共享同一个 ref，避免再搭一层回调桥。
   */
  walkingRef: React.MutableRefObject<boolean>
  posRef: React.MutableRefObject<PetPos | null>
  setPos: (pos: PetPos) => void
  persist: (pos: PetPos) => void
  /** 开始走的时候收掉正在做的卖萌动作——两套动画叠在一起会打架。 */
  onWalkStart?: () => void
}

export function usePetWalk({
  ready,
  walkingRef,
  posRef,
  setPos,
  persist,
  onWalkStart,
}: UsePetWalkOptions) {
  const heldRef = useRef<Set<string>>(new Set())
  const walkRaf = useRef<number | null>(null)
  const walkTs = useRef(0)

  const [walking, setWalking] = useState(false)
  const [facing, setFacing] = useState<"left" | "right">("right")

  // onWalkStart 每次渲染都是新函数，放进依赖会让整段监听反复重绑，
  // 用 ref 固定住最新的一份。
  const walkStartRef = useRef(onWalkStart)
  walkStartRef.current = onWalkStart

  useEffect(() => {
    if (!ready) return

    const maxLeft = () => Math.max(PET_EDGE, window.innerWidth - petSize() - PET_EDGE)
    const maxTop = () => Math.max(PET_EDGE, window.innerHeight - petSize() - PET_EDGE)

    const isTyping = (target: EventTarget | null) => {
      const el = target as HTMLElement | null
      if (!el || !el.tagName) return false
      const tag = el.tagName.toLowerCase()
      return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable
    }

    // 页面被锁滚动 = 有模态层（灯箱、街机）在，方向键归它
    const modalOpen = () => document.body.style.overflow === "hidden"

    const canMove = (dir: readonly [number, number]) => {
      const cur = posRef.current
      if (!cur) return false
      if (dir[0] < 0) return cur.left > PET_EDGE + 0.5
      if (dir[0] > 0) return cur.left < maxLeft() - 0.5
      if (dir[1] < 0) return cur.top > PET_EDGE + 0.5
      if (dir[1] > 0) return cur.top < maxTop() - 0.5
      return false
    }

    const tick = (ts: number) => {
      // 第一帧没有上一帧可比，dt 记 0，避免出现一次大跳
      const dt = walkTs.current ? Math.min(0.05, (ts - walkTs.current) / 1000) : 0
      walkTs.current = ts

      let dx = 0
      let dy = 0
      heldRef.current.forEach((key) => {
        const dir = DIR_KEYS[key]
        if (!dir) return
        dx += dir[0]
        dy += dir[1]
      })

      if ((!dx && !dy) || !posRef.current) {
        walkRaf.current = null
        walkTs.current = 0
        walkingRef.current = false
        setWalking(false)
        if (posRef.current) persist(posRef.current)
        return
      }

      if (dx < 0) setFacing("left")
      else if (dx > 0) setFacing("right")

      const length = Math.hypot(dx, dy) || 1
      const speed = WALK_SPEED * (heldRef.current.has("Shift") ? RUN_MULTIPLIER : 1)
      const step = (speed * dt) / length
      const cur = posRef.current
      const next = {
        left: clamp(cur.left + dx * step, PET_EDGE, maxLeft()),
        top: clamp(cur.top + dy * step, PET_EDGE, maxTop()),
      }

      // 整个方向都顶到边了就别再空渲染，等下一步有位移再说
      if (next.left !== cur.left || next.top !== cur.top) setPos(next)
      walkRaf.current = window.requestAnimationFrame(tick)
    }

    const ensureWalk = () => {
      if (walkRaf.current) return
      walkTs.current = 0
      walkRaf.current = window.requestAnimationFrame(tick)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      // 焦点在输入框里时完全不接管——方向键得留给光标
      if (isTyping(event.target) || modalOpen()) return

      if (event.key === "Shift") {
        // Shift 只是速度修饰键，不自己启动循环
        heldRef.current.add("Shift")
        return
      }

      const key = normalizeKey(event.key)
      if (!key) return
      // 贴到边缘、这个方向已经没路可走时把按键还给页面，
      // 方向键恢复成滚动。否则它会永久吃掉站点的键盘滚动。
      if (!canMove(DIR_KEYS[key])) return

      event.preventDefault()
      heldRef.current.add(key)

      if (!walkingRef.current) {
        walkingRef.current = true
        setWalking(true)
        walkStartRef.current?.()
      }
      ensureWalk()
    }

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === "Shift") {
        heldRef.current.delete("Shift")
        return
      }
      const key = normalizeKey(event.key)
      if (!key) return
      heldRef.current.delete(key)
    }

    // 切走标签页时物理按键的 keyup 收不到，不清空会一直走下去
    const onBlur = () => heldRef.current.clear()

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("keyup", onKeyUp)
    window.addEventListener("blur", onBlur)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("blur", onBlur)
      if (walkRaf.current) {
        window.cancelAnimationFrame(walkRaf.current)
        walkRaf.current = null
      }
      heldRef.current.clear()
    }
  }, [ready, walkingRef, posRef, setPos, persist])

  return { walking, facing, walkingRef }
}
