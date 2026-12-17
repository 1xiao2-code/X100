import { RING_SIZE, type Runtime } from "./contra-core"

/**
 * 声音引擎：jsnes 把采样推进环形缓冲，ScriptProcessor 再从缓冲里取出来。
 *
 * 从 contra-arcade.tsx 拆出来的原因：这段逻辑不碰任何 React 状态，
 * 唯一需要「实时」读到的是当前的 Runtime（暂停时要立刻静音）。
 * 所以传一个 getter 进来，而不是把整个组件的作用域搬过来。
 *
 * 浏览器要求音频上下文必须由用户交互触发，所以调用方会在每次按键时
 * 顺手调一次——已创建就只做 resume，重复调用没有副作用。
 */
export function ensureAudio(getRuntime: () => Runtime | null) {
  const rt = getRuntime()
  if (!rt) return
  if (rt.audio) {
    if (rt.audio.ctx.state === "suspended") rt.audio.ctx.resume().catch(() => {})
    return
  }
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  try {
    const ctx = new AC()
    const node = ctx.createScriptProcessor(1024, 0, 2)
    const gain = ctx.createGain()
    gain.gain.value = 0.5
    node.connect(gain)
    gain.connect(ctx.destination)
    node.onaudioprocess = (event) => {
      const l = event.outputBuffer.getChannelData(0)
      const r = event.outputBuffer.getChannelData(1)
      const cur = getRuntime()
      if (!cur || !cur.running) {
        l.fill(0)
        r.fill(0)
        return
      }
      const ring = cur.ring
      for (let i = 0; i < l.length; i++) {
        if (ring.buffered >= 2) {
          l[i] = ring.data[ring.read]
          ring.read = (ring.read + 1) & (RING_SIZE - 1)
          r[i] = ring.data[ring.read]
          ring.read = (ring.read + 1) & (RING_SIZE - 1)
          ring.buffered -= 2
        } else {
          l[i] = 0
          r[i] = 0
        }
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {})
    rt.audio = { ctx, node, gain }
  } catch {
    // 没有声音照样能玩，不打断
  }
}
