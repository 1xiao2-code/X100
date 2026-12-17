"use client"

import { useEffect, useRef, useState } from "react"
import { SlotClock, useDaySlot } from "@/components/x100-slots"
import { useShutterSound } from "@/components/sound-effects"
import { usePetBlink } from "@/hooks/use-pet-blink"
import { usePetPosition } from "@/hooks/use-pet-position"
import { usePetWalk } from "@/hooks/use-pet-walk"
import { usePetAntics } from "@/hooks/use-pet-antics"
import { usePupilTracking } from "@/hooks/use-pupil-tracking"
import X100CameraArt from "@/components/x100-camera-art"

/**
 * X100, sitting in the corner of the desk.
 *
 * 像素块相机桌宠。它能做的事：
 *   - 拖到屏幕任意角落，位置会记住；
 *   - 方向键 / WASD 让它走起来，Shift 是快跑；
 *   - 鼠标靠近时瞳孔跟着你，静止三十秒会抬头看天；
 *   - 每隔一段随机时间卖个萌（歪头、小跳、眨眼、抖一下、看向别处）；
 *   - 点一下弹出当天光线读数，右键叫出街机。
 *
 * 这个文件现在只负责「把上面这些拼起来」和「长什么样」。
 * 四套行为各自在 hooks/ 里（use-pet-position / walk / antics / blink
 * 和 use-pupil-tracking），机身图形在 x100-camera-art.tsx。
 * 拆之前这里是 704 行，改一个镜头像素的坐标要在七百行里翻。
 *
 * Desktop only. Dragging is a pointer gesture, and at this size it would
 * fight page scrolling on a phone for no benefit.
 */

export default function X100CameraPet() {
  const { active, slot } = useDaySlot()
  const { playShutterSound } = useShutterSound()

  const buttonRef = useRef<HTMLButtonElement>(null)
  /** 行走状态与卖萌逻辑共享，避免互相回调绕圈 */
  const walkingRef = useRef(false)
  const prevSlot = useRef<number | null>(null)

  const [open, setOpen] = useState(false)
  const [flash, setFlash] = useState(0)
  const [alert, setAlert] = useState(false)

  const { blinking, blink } = usePetBlink()

  const {
    pos,
    ready,
    dragging,
    posRef,
    setPos,
    persist,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  } = usePetPosition()

  const { antic, setAntic } = usePetAntics({
    ready,
    walkingRef,
    onBlink: blink,
  })

  const { walking, facing } = usePetWalk({
    ready,
    walkingRef,
    posRef,
    setPos,
    persist,
    onWalkStart: () => setAntic(null),
  })

  usePupilTracking({
    ready,
    targetRef: buttonRef,
    onLookUp: () => blink(true),
  })

  // 出现后不久眨一下，让它读起来是「醒了」而不是「贴上去的贴纸」
  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => blink(true), 900)
    return () => window.clearTimeout(timer)
  }, [ready, blink])

  // 整点（时段切换）是唯一有排程的事件：镜头环转一圈、色温变色，
  // 让这个变化被看见，而不是悄悄发生。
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

  // 卡片打开时 Esc 收起
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  /** 按快门：和站里其它链接用同一个声音，闪一下，眼睛眨一下。 */
  const shutter = () => {
    playShutterSound()
    setFlash((n) => n + 1)
    setOpen((v) => !v)
    blink()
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
        data-no-hitstop
        aria-label="X100 相机。点一下看今天的光，拖动能放到别处，方向键可以让它走起来，右键玩魂斗罗。"
        aria-expanded={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => onPointerUp(event, shutter)}
        onKeyDown={onKeyDown}
      >
        <X100CameraArt flash={flash} />
      </button>
    </div>
  )
}
