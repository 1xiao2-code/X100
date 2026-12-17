/**
 * 魂斗罗街机的常量、按键映射与纯函数。
 *
 * 从 contra-arcade.tsx 拆出来的第一层：这里没有任何 React，只有
 * 「NES 怎么按键」「水怎么认」「卡带怎么转成字符串」这类事实。
 * 主组件负责状态与生命周期，这里负责定义。
 */

export const ROM_URL = "/arcade/contra.nes"
export const SCREEN_W = 256
export const SCREEN_H = 240
export const FRAME_MS = 1000 / 60
export const RING_SIZE = 32768

export type Phase = "loading" | "playing" | "paused" | "error"

// jsnes 的按键位，就是 NES 标准手柄的顺序
export const BTN = { A: 0, B: 1, SELECT: 2, START: 3, UP: 4, DOWN: 5, LEFT: 6, RIGHT: 7 } as const

// 方向键给方向，J/Z 跳，K/X 开枪，Enter 开始，Shift 选择。
// WASD 也认，因为很多人摸键盘的第一反应就是这套。
const KEY_MAP: Record<string, number> = {
  ArrowUp: BTN.UP,
  ArrowDown: BTN.DOWN,
  ArrowLeft: BTN.LEFT,
  ArrowRight: BTN.RIGHT,
  w: BTN.UP,
  s: BTN.DOWN,
  a: BTN.LEFT,
  d: BTN.RIGHT,
  j: BTN.A,
  z: BTN.A,
  k: BTN.B,
  x: BTN.B,
  Enter: BTN.START,
  Shift: BTN.SELECT,
}

export function mapKey(raw: string): number | null {
  const key = raw.length === 1 ? raw.toLowerCase() : raw
  return key in KEY_MAP ? KEY_MAP[key] : null
}

// ── 隐藏房间 ────────────────────────────────────────────────────────
// 「上上下下左左右右」。它不是 NES 的按键，是这间屋子的门。
export const SECRET_SEQ = ["up", "up", "down", "down", "left", "right", "left", "right"] as const

// 水面占比超过这个值才算「这一关有水」。第一关的水大概覆盖下半屏两成半。
export const WATER_THRESHOLD = 0.08

// 玩家 Y 坐标在 RAM $01（魂斗罗 U 版）：站在开局岩台上是 100，
// 掉进水里稳定在 212。
//
// 两个阈值而不是一个：下水线 175、上岸线 130，中间那段是「不确定区」。
// 单阈值会在 175 附近来回抖——贴近水面游一下、跳一下，状态就被翻掉，
// 玩家明明在水里，程序却认为他上岸了，暗号自然按不出来。
export const PLAYER_Y_ADDR = 0x01
export const SUBMERGED_Y = 175
export const SURFACED_Y = 130

export function dirOf(raw: string): string | null {
  if (raw.startsWith("Arrow")) return raw.slice(5).toLowerCase()
  if (raw.length !== 1) return null
  const k = raw.toLowerCase()
  if (k === "w") return "up"
  if (k === "s") return "down"
  if (k === "a") return "left"
  if (k === "d") return "right"
  return null
}

/** 触屏十字键没有键盘事件，靠这张表把它接进暗号序列。
    否则手机上根本凑不出 ↑↑↓↓←→←→，那扇门就只对键盘开。 */
export const DIR_BY_BTN: Record<number, string> = {
  [BTN.UP]: "up",
  [BTN.DOWN]: "down",
  [BTN.LEFT]: "left",
  [BTN.RIGHT]: "right",
}

/** 帧缓冲是 0x00BBGGRR，魂斗罗的水是一整片高蓝、低红。 */
export function isWaterPixel(c: number) {
  const r = c & 0xff
  const g = (c >> 8) & 0xff
  const b = (c >> 16) & 0xff
  return b > 120 && b > g + 28 && g > r
}

/** jsnes 的 loadROM 收的是二进制字符串，不是 ArrayBuffer。 */
export function toBinaryString(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  const parts: string[] = []
  for (let i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk) as unknown as number[]))
  }
  return parts.join("")
}

export type Runtime = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nes: any
  running: boolean
  raf: number | null
  credit: number
  last: number
  ring: { data: Float32Array; read: number; write: number; buffered: number }
  audio: { ctx: AudioContext; node: ScriptProcessorNode; gain: GainNode } | null
}
