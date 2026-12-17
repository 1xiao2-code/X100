"use client"

import { BTN } from "./contra-core"

/**
 * 街机底部的两块 UI：键盘提示条 + 触屏手柄。
 *
 * 纯展示——按下 / 抬起要干什么由父组件的 hold() 决定，因为那里面
 * 牵着暗号判定和音频唤醒。这里只负责长什么样、哪根手指按在哪个键上。
 */

export type HoldHandlers = {
  onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => void
  onPointerCancel: () => void
}

export type Hold = (btn: number) => HoldHandlers

export default function ContraControls({ hold }: { hold: Hold }) {
  return (
    <>
      <div className="arcade__hint">
        <span>
          <kbd>← → ↑ ↓</kbd> 移动
        </span>
        <span>
          <kbd>J</kbd> 跳
        </span>
        <span>
          <kbd>K</kbd> 射击
        </span>
        <span>
          <kbd>Enter</kbd> 开始
        </span>
        <span>
          <kbd>P</kbd> 暂停
        </span>
        <span>
          <kbd>Esc</kbd> 退出
        </span>
      </div>

      {/* 触屏手柄。手机上没键盘，这是唯一的操作方式。
          只在粗指针设备（手指）显示，桌面上不占地方。 */}
      <div className="arcade__pad" aria-label="触屏手柄">
        <div className="arcade__dpad">
          <button type="button" className="arcade__key arcade__key--up" aria-label="上" {...hold(BTN.UP)}>
            ▲
          </button>
          <button type="button" className="arcade__key arcade__key--left" aria-label="左" {...hold(BTN.LEFT)}>
            ◀
          </button>
          <button type="button" className="arcade__key arcade__key--right" aria-label="右" {...hold(BTN.RIGHT)}>
            ▶
          </button>
          <button type="button" className="arcade__key arcade__key--down" aria-label="下" {...hold(BTN.DOWN)}>
            ▼
          </button>
        </div>

        <div className="arcade__faces">
          <button type="button" className="arcade__key arcade__key--b" aria-label="射击" {...hold(BTN.B)}>
            B
          </button>
          <button type="button" className="arcade__key arcade__key--a" aria-label="跳跃" {...hold(BTN.A)}>
            A
          </button>
          <button type="button" className="arcade__key arcade__key--start" aria-label="开始" {...hold(BTN.START)}>
            START
          </button>
        </div>
      </div>
    </>
  )
}
