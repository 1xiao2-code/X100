"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { SlotClock, useDaySlot } from "@/components/x100-slots"
import { useShutterSound } from "@/components/sound-effects"

/**
 * X100, sitting in the corner of the desk.
 *
 * 像素块相机桌宠。它有两种动作：
 *   - 常驻的呼吸浮动（很慢，几乎察觉不到，只是让它不像贴纸）；
 *   - 随机卖萌（每隔一段随机时间，随机挑一个小动作：歪头、小跳、
 *     眨眼、抖一下、或者瞳孔看向别处）。
 * 这些「随机」动作有稀有度，避免一直动个不停反而被眼睛归类成背景。
 *
 * The body is drawn as inline SVG parts (top plate, lens ring, viewfinder,
 * dials) rather than one flat image, because the parts need to move
 * independently: the pupil tracks the cursor, the lens ring ticks round when
 * the hour changes, the whole body leans a degree or two toward you.
 *
 * 像素化：机身不再用渐变和圆角，全部是硬直角的纯色块，镜头/取景器
 * 用方块点阵拼出来，再叠加 image-rendering: pixelated 增强颗粒感。
 *
 * Desktop only. Dragging is a pointer gesture, and at this size it would fight
 * page scrolling on a phone for no benefit.
 */

// 手机上缩到 54：72px 的相机压在窄屏内容上像块补丁，而且拇指容易误触。
// CSS 里的 --pet-size 必须和这两个数字保持同步。
const SIZE_DESKTOP = 72
const SIZE_MOBILE = 54

/** 当前视口下的桌宠边长。边界计算、拖拽、初始位置都用它。 */
function petSize() {
  if (typeof window === "undefined") return SIZE_DESKTOP
  return window.innerWidth < 768 ? SIZE_MOBILE : SIZE_DESKTOP
}

const EDGE = 8
const DEFAULT_MARGIN = 28
const DRAG_SLOP = 4
const IDLE_MS = 30_000
const STORE_KEY = "x100-pet-pos"

// 方向键行走：像素/秒。320 大约一秒走过四个桌宠身位，
// 按住 Shift 翻倍——和大多数 2D 游戏里的「奔跑」手感一致。
const WALK_SPEED = 320
const RUN_MULTIPLIER = 1.9

// 每个键对应的位移向量。方向键之外还认 WASD：
// 这个站点的访客里玩 MC 的比例不低，WASD 是他们的肌肉记忆。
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

// 随机卖萌动作：每隔 MISC_MIN~MISC_MAX 毫秒随机挑一个。
const MISC_MIN = 8_000
const MISC_MAX = 20_000

// 卖萌动作集合：weight 是权重，越大越常出现。
type Antic = "wobble" | "hop" | "blink" | "lookaway" | "shake"

const ANTICS: { key: Antic; weight: number }[] = [
  { key: "blink", weight: 5 },
  { key: "wobble", weight: 3 },
  { key: "lookaway", weight: 3 },
  { key: "hop", weight: 2 },
  { key: "shake", weight: 1 },
]

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

type Pos = { left: number; top: number }

export default function X100CameraPet() {
  const { active, slot } = useDaySlot()
  const { playShutterSound } = useShutterSound()

  const buttonRef = useRef<HTMLButtonElement>(null)
  const dragRef = useRef<{
    dx: number
    dy: number
    moved: boolean
    sx: number
    sy: number
  } | null>(null)
  const posRef = useRef<Pos | null>(null)
  const prevSlot = useRef<number | null>(null)
  const blinkTimer = useRef<number | null>(null)

  // 行走状态单独放在 ref 里，因为它每帧都在变，走 state 会让整棵树
  // 一秒重渲染六十次。state 只在「开始走 / 停下」两个瞬间翻一次。
  const heldRef = useRef<Set<string>>(new Set())
  const walkRaf = useRef<number | null>(null)
  const walkTs = useRef(0)
  const walkingRef = useRef(false)

  const [pos, setPos] = useState<Pos | null>(null)
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  const [flash, setFlash] = useState(0)
  const [blinking, setBlinking] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [alert, setAlert] = useState(false)
  const [antic, setAntic] = useState<Antic | null>(null)
  const [walking, setWalking] = useState(false)
  const [facing, setFacing] = useState<"left" | "right">("right")

  /** Quick shut of the viewfinder eye, optionally twice. */
  const blink = useCallback((double = false) => {
    if (blinkTimer.current) window.clearTimeout(blinkTimer.current)
    setBlinking(true)
    blinkTimer.current = window.setTimeout(() => {
      setBlinking(false)
      if (!double) return
      blinkTimer.current = window.setTimeout(() => {
        setBlinking(true)
        blinkTimer.current = window.setTimeout(() => setBlinking(false), 150)
      }, 190)
    }, 130)
  }, [])

  // Restore where the visitor left it, or park it in the corner.
  useEffect(() => {
    const maxLeft = window.innerWidth - petSize() - EDGE
    const maxTop = window.innerHeight - petSize() - EDGE
    let saved: Pos | null = null
    try {
      const raw = window.localStorage.getItem(STORE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Pos
        if (typeof parsed?.left === "number" && typeof parsed?.top === "number") saved = parsed
      }
    } catch {
      // A corrupt or blocked store just means we use the default corner.
    }
    // 手机贴角更紧一点，别在窄屏中间留一大块空白
    const margin = window.innerWidth < 768 ? 16 : DEFAULT_MARGIN
    const start = saved ?? {
      left: window.innerWidth - petSize() - margin,
      top: window.innerHeight - petSize() - margin,
    }
    const valid = { left: clamp(start.left, EDGE, maxLeft), top: clamp(start.top, EDGE, maxTop) }
    posRef.current = valid
    setPos(valid)
    setReady(true)
  }, [])

  // Keep it on screen when the window shrinks.
  useEffect(() => {
    const onResize = () => {
      const current = posRef.current
      if (!current) return
      const next = {
        left: clamp(current.left, EDGE, window.innerWidth - petSize() - EDGE),
        top: clamp(current.top, EDGE, window.innerHeight - petSize() - EDGE),
      }
      posRef.current = next
      setPos(next)
    }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  // The eye follows the cursor; thirty seconds of stillness and it looks up.
  useEffect(() => {
    if (!ready) return
    const el = buttonRef.current
    if (!el) return

    let idleTimer: number | null = null
    let frame = 0
    let pointer: { x: number; y: number } | null = null

    const lookUp = () => {
      el.style.setProperty("--pupil-x", "0px")
      el.style.setProperty("--pupil-y", "-1.7px")
      el.style.setProperty("--lean", "0deg")
      blink(true)
    }

    const apply = () => {
      frame = 0
      if (!pointer) return
      const rect = el.getBoundingClientRect()
      // The viewfinder window sits at 57/72 across and 33/72 down.
      const cx = rect.left + rect.width * (57 / 72)
      const cy = rect.top + rect.height * (33 / 72)
      const dx = pointer.x - cx
      const dy = pointer.y - cy
      const distance = Math.hypot(dx, dy) || 1
      // Attention fades with distance. A cursor across the room should leave the
      // eye at rest — it only looks at you once you come closer, and that
      // change of state is the whole reason it feels alive.
      const reach = clamp(1 - Math.max(0, distance - 120) / 320, 0, 1)
      const offset = 2.4 * reach
      el.style.setProperty("--pupil-x", `${(dx / distance) * offset}px`)
      el.style.setProperty("--pupil-y", `${(dy / distance) * offset}px`)
      el.style.setProperty("--lean", `${clamp(dx / 900, -1.1, 1.1) * reach}deg`)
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
  }, [ready, blink])

  // A single blink shortly after it appears, so it reads as awake rather than
  // as a sticker that was pasted on.
  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => blink(true), 900)
    return () => window.clearTimeout(timer)
  }, [ready, blink])

  // 随机卖萌：每隔一段随机时间，按权重挑一个小动作，做一小会儿就停下。
  // 动作之间刻意留一段「静止」空隙——如果一直动，几秒后就会被当成背景。
  useEffect(() => {
    if (!ready) return
    let timer: number | null = null
    let cleanup: number | null = null

    const roll = () => {
      // 正在被方向键带着走的时候不要插播卖萌动作，走完再说。
      if (walkingRef.current) {
        timer = window.setTimeout(roll, MISC_MIN + Math.random() * (MISC_MAX - MISC_MIN))
        return
      }
      // 权重随机选一个动作
      const total = ANTICS.reduce((s, a) => s + a.weight, 0)
      let r = Math.random() * total
      let picked: Antic = "blink"
      for (const a of ANTICS) {
        r -= a.weight
        if (r <= 0) {
          picked = a.key
          break
        }
      }
      setAntic(picked)

      // 每个动作的持续时间，结束后归位
      const DURATION: Record<Antic, number> = {
        blink: 350,
        wobble: 700,
        lookaway: 900,
        hop: 520,
        shake: 420,
      }
      if (picked === "blink") blink(true)
      cleanup = window.setTimeout(() => setAntic(null), DURATION[picked])

      // 排下一次
      timer = window.setTimeout(roll, MISC_MIN + Math.random() * (MISC_MAX - MISC_MIN))
    }

    timer = window.setTimeout(roll, 3_000)
    return () => {
      if (timer) window.clearTimeout(timer)
      if (cleanup) window.clearTimeout(cleanup)
    }
  }, [ready, blink])

  // The hour turning over is the one scheduled event: the ring ticks round and
  // the colour temperature changes, so the shift is noticed rather than silent.
  useEffect(() => {
    if (active === null) return
    if (prevSlot.current === null) {
      prevSlot.current = active
      return
    }
    if (prevSlot.current === active) return
    prevSlot.current = active
    setAlert(false)
    const start = window.requestAnimationFrame(() => {
      setAlert(true)
      blink()
    })
    const timer = window.setTimeout(() => setAlert(false), 820)
    return () => {
      window.cancelAnimationFrame(start)
      window.clearTimeout(timer)
    }
  }, [active, blink])

  useEffect(() => {
    return () => {
      if (blinkTimer.current) window.clearTimeout(blinkTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  const persist = useCallback((value: Pos) => {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(value))
    } catch {
      // Position persistence is a nicety, not a requirement.
    }
  }, [])

  // ── 方向键行走 ─────────────────────────────────────────────────────
  // 按住方向键 / WASD 让它沿屏幕地面走起来，按住 Shift 是快跑；
  // 松开后位置像拖动一样被记住。
  //
  // 两个必要的让步：
  //   1. 焦点在输入框里时完全不接管——方向键得留给光标；
  //   2. 贴到屏幕边缘、这个方向已经没路可走时，把按键还给页面，
  //      方向键恢复成滚动。否则它会永久吃掉站点的键盘滚动。
  useEffect(() => {
    if (!ready) return

    const maxLeft = () => Math.max(EDGE, window.innerWidth - petSize() - EDGE)
    const maxTop = () => Math.max(EDGE, window.innerHeight - petSize() - EDGE)

    const isTyping = (target: EventTarget | null) => {
      const el = target as HTMLElement | null
      if (!el || !el.tagName) return false
      const tag = el.tagName.toLowerCase()
      return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable
    }

    // 页面被锁滚动 = 有模态层（灯箱、启动屏）在，方向键归它。
    const modalOpen = () => document.body.style.overflow === "hidden"

    const canMove = (dir: readonly [number, number]) => {
      const cur = posRef.current
      if (!cur) return false
      if (dir[0] < 0) return cur.left > EDGE + 0.5
      if (dir[0] > 0) return cur.left < maxLeft() - 0.5
      if (dir[1] < 0) return cur.top > EDGE + 0.5
      if (dir[1] > 0) return cur.top < maxTop() - 0.5
      return false
    }

    const tick = (ts: number) => {
      // 第一帧没有上一帧可比，dt 记 0，避免出现一次大跳。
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

      if (dx < 0) setFacing((f) => (f === "left" ? f : "left"))
      else if (dx > 0) setFacing((f) => (f === "right" ? f : "right"))

      const length = Math.hypot(dx, dy) || 1
      const speed = WALK_SPEED * (heldRef.current.has("Shift") ? RUN_MULTIPLIER : 1)
      const step = (speed * dt) / length
      const cur = posRef.current
      const next = {
        left: clamp(cur.left + dx * step, EDGE, maxLeft()),
        top: clamp(cur.top + dy * step, EDGE, maxTop()),
      }
      posRef.current = next
      // 整个方向都顶到边了就别再空渲染，等下一步有位移再说。
      if (next.left !== cur.left || next.top !== cur.top) setPos(next)
      walkRaf.current = window.requestAnimationFrame(tick)
    }

    const ensureWalk = () => {
      if (walkRaf.current) return
      walkTs.current = 0
      walkRaf.current = window.requestAnimationFrame(tick)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target) || modalOpen()) return

      if (event.key === "Shift") {
        // Shift 只是速度修饰键，不自己启动循环。
        heldRef.current.add("Shift")
        return
      }

      const key = normalizeKey(event.key)
      if (!key) return
      if (!canMove(DIR_KEYS[key])) return

      event.preventDefault()
      heldRef.current.add(key)
      if (!walkingRef.current) {
        walkingRef.current = true
        setWalking(true)
        // 走起来就先把正在做的卖萌动作收掉，两套动画叠在一起会打架。
        setAntic(null)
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

    // 切走标签页时物理按键的 keyup 收不到，不清空会一直走下去。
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
  }, [ready, persist])

  /** Press the shutter: same sound the rest of the site already uses on links. */
  const shutter = () => {
    playShutterSound()
    setFlash((n) => n + 1)
    setOpen((v) => !v)
    blink()
  }

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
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
  }

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag) return
    if (!drag.moved && Math.hypot(event.clientX - drag.sx, event.clientY - drag.sy) > DRAG_SLOP) {
      drag.moved = true
      setDragging(true)
    }
    if (!drag.moved) return
    const next = {
      left: clamp(event.clientX - drag.dx, EDGE, window.innerWidth - petSize() - EDGE),
      top: clamp(event.clientY - drag.dy, EDGE, window.innerHeight - petSize() - EDGE),
    }
    posRef.current = next
    setPos(next)
  }

  const onPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (!drag) return
    // A drag that actually moved is a placement gesture, not a click.
    if (drag.moved) {
      if (posRef.current) persist(posRef.current)
      return
    }
    shutter()
  }

  /** 右键：把街机叫出来。事件走 window，桌宠不需要知道街机层在哪。 */
  const summonArcade = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    blink(true)
    window.dispatchEvent(new Event("x100:arcade"))
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    shutter()
  }

  return (
    <div
      className="x100-pet"
      data-ready={ready}
      data-open={open}
      data-blink={blinking}
      data-alert={alert}
      data-antic={antic ?? ""}
      data-dragging={dragging}
      data-walk={walking}
      data-facing={facing}
      onContextMenu={summonArcade}
      style={
        {
          // --x100-tint：色温随时段变，驱动指示灯 + 读数条。
          // --x100-accent：固定的霓虹青，驱动表情/眼睛/脚/机身描边，
          //   让桌宠本体的「萌感」不随色温漂移。
          "--x100-tint": slot?.tint ?? "#7df9ff",
          "--x100-accent": "#7df9ff",
          ...(pos ? { left: pos.left, top: pos.top, right: "auto", bottom: "auto" } : null),
        } as React.CSSProperties
      }
    >
      {open && (
        <div className="x100-pet__card" role="dialog" aria-label="X100 光线读数">
          <span className="x100-pet__corner x100-pet__corner--tl" aria-hidden="true" />
          <span className="x100-pet__corner x100-pet__corner--br" aria-hidden="true" />

          <div className="x100-readout__row">
            <span className="x100-readout__icon">{slot?.icon}</span>
            <div className="x100-readout__copy">
              <p className="x100-readout__kicker">{slot?.kicker ?? "X100"}</p>
              <p className="x100-readout__note">{slot?.note ?? ""}</p>
            </div>
          </div>

          <SlotClock active={active} name="x100-pet-clock" />

          <button type="button" className="x100-pet__arcade" onClick={summonArcade}>
            ▶ 玩魂斗罗
          </button>

          <p className="x100-pet__hint">再点一下收起</p>
        </div>
      )}

      <span className="x100-pet__keys" aria-hidden="true">
        <span className="x100-pet__keys-move">← ↑ ↓ → 移动</span>
        <span className="x100-pet__keys-touch">拖动我 · 点开玩魂斗罗</span>
        <span className="x100-pet__keys-arcade">右键 · 魂斗罗</span>
      </span>

      <button
        ref={buttonRef}
        type="button"
        className="x100-pet__body"
        aria-label="X100 相机。点一下看今天的光，拖动能放到别处，方向键可以让它走起来，右键玩魂斗罗。"
        aria-expanded={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <svg viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g className="x100-pet__camera">
            {/* ── 像素块机身（无渐变、无圆角，硬直角纯色块） ── */}

            {/* 机身主体：黑皮革下半部，像素化的银顶盖 */}
            <rect
              x="4"
              y="26"
              width="64"
              height="34"
              fill="#141419"
              stroke="var(--x100-accent)"
              strokeWidth="2"
            />
            {/* 皮革上的像素纹理块 */}
            <rect x="4" y="26" width="64" height="6" fill="#1c1c22" />
            <rect x="8" y="34" width="14" height="20" fill="#101014" />

            {/* 像素拨盘：方块堆叠，画在顶盖前 */}
            <rect x="10" y="12" width="8" height="8" fill="#c6cad1" stroke="#6f757d" strokeWidth="1.5" />
            <rect x="11.5" y="10.5" width="5" height="3" fill="#dde0e5" />
            <rect x="28" y="13" width="7" height="7" fill="#aeb3ba" stroke="#6f757d" strokeWidth="1.5" />

            {/* 像素银顶盖 */}
            <rect x="4" y="18" width="64" height="10" fill="#c9cdd4" stroke="#7b8189" strokeWidth="1.5" />
            <rect x="4" y="18" width="64" height="3" fill="#e4e7eb" />

            {/* 像素热靴 */}
            <rect x="40" y="13" width="14" height="5" fill="#7c8289" />
            <rect x="43" y="15" width="8" height="3" fill="#33373d" />

            {/* 像素手柄纹理 */}
            <rect x="6" y="34" width="2" height="18" fill="#2a2a33" />
            <rect x="10" y="34" width="2" height="18" fill="#2a2a33" />
            <rect x="14" y="34" width="2" height="18" fill="#2a2a33" />

            {/* 色温指示灯 */}
            <rect x="64" y="22" width="3" height="3" fill="var(--x100-tint)" />

            {/* ── 像素镜头：方块点阵 ── */}
            <g transform="translate(0 -1)">
              {/* 外镜筒 */}
              <rect x="12" y="30" width="32" height="31" fill="#15151a" stroke="#8b9199" strokeWidth="2" />
              {/* 像素镜头环：一圈小方块 */}
              <rect x="17" y="33" width="5" height="5" fill="#41454d" />
              <rect x="25" y="33" width="5" height="5" fill="#41454d" />
              <rect x="33" y="33" width="5" height="5" fill="#41454d" />
              <rect x="17" y="41" width="5" height="5" fill="#41454d" />
              <rect x="33" y="41" width="5" height="5" fill="#41454d" />
              <rect x="17" y="49" width="5" height="5" fill="#41454d" />
              <rect x="25" y="49" width="5" height="5" fill="#41454d" />
              <rect x="33" y="49" width="5" height="5" fill="#41454d" />
              {/* 镜片玻璃：方块 */}
              <rect x="21" y="38" width="14" height="14" fill="#141b26" stroke="#43536a" strokeWidth="1" />
              <rect x="24" y="41" width="6" height="6" fill="#2a3a50" />
              <rect x="27" y="44" width="4" height="4" fill="#43536a" />
            </g>

            {/* ── 取景器：像素眼睛 + 表情（加大，作为「脸」） ── */}
            <rect x="46" y="26" width="22" height="15" fill="#0a0a0f" stroke="#4d525a" strokeWidth="2" />
            <rect
              className="x100-pet__window-glow"
              x="46"
              y="26"
              width="22"
              height="15"
              fill="var(--x100-tint)"
              fillOpacity="0.12"
            />
            {/* 像素瞳孔（眼睛），加大到 8x8 */}
            <g className="x100-pet__eye">
              <rect className="x100-pet__pupil" x="52" y="29" width="8" height="8" fill="var(--x100-accent)" />
              <rect className="x100-pet__pupil" x="54" y="30" width="3" height="3" fill="#fff" fillOpacity="0.8" />
            </g>
            {/* 表情：眉毛 + 嘴巴（默认开心表情） */}
            <g className="x100-pet__face">
              {/* 眉毛 */}
              <rect className="x100-pet__brow" x="50" y="27" width="5" height="2" fill="var(--x100-accent)" />
              <rect className="x100-pet__brow" x="59" y="27" width="5" height="2" fill="var(--x100-accent)" />
              {/* 嘴巴（微笑的像素弧，位于眼睛下方） */}
              <rect className="x100-pet__mouth" x="54" y="38.5" width="3" height="2" fill="var(--x100-accent)" />
              <rect className="x100-pet__mouth" x="57" y="38.5" width="3" height="2" fill="var(--x100-accent)" />
            </g>

            {/* ── 像素小脚 ── */}
            <g className="x100-pet__feet">
              <rect className="x100-pet__foot x100-pet__foot--l" x="18" y="59" width="8" height="5" fill="#1c1c22" stroke="var(--x100-accent)" strokeWidth="1.5" />
              <rect className="x100-pet__foot x100-pet__foot--r" x="38" y="59" width="8" height="5" fill="#1c1c22" stroke="var(--x100-accent)" strokeWidth="1.5" />
            </g>

            {flash > 0 && (
              <rect
                key={flash}
                className="x100-pet__flash"
                x="4"
                y="18"
                width="64"
                height="42"
                fill="#fff"
              />
            )}
          </g>
        </svg>
      </button>
    </div>
  )
}
