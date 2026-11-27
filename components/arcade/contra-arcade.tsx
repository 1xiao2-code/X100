"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/**
 * 街机层：在站点里跑 NES《魂斗罗》。
 *
 * 卡带来自 childhood-arcade 目录登记的来源
 * （jsnes 测试仓库的 Contra1 (U) 30 命改版，131088 字节，
 * SHA-256 0834713e18a72b1941ceaf42d55043f12de7c8a82e35f21f2badfa59e294ecd3），
 * 放在 public/arcade/contra.nes。模拟器是 jsnes，纯前端运行，
 * 卡带不出浏览器、不上传任何数据。
 *
 * 打开方式：在右下角的相机桌宠上点右键（见 x100-camera-pet.tsx）。
 * 桌宠只发一个 window 事件，这里监听——两边互不引用，拆掉任何一个都不会连坐。
 */

const ROM_URL = "/arcade/contra.nes"
const SCREEN_W = 256
const SCREEN_H = 240
const FRAME_MS = 1000 / 60
const RING_SIZE = 32768

type Phase = "loading" | "playing" | "paused" | "error"

// jsnes 的按键位，就是 NES 标准手柄的顺序
const BTN = { A: 0, B: 1, SELECT: 2, START: 3, UP: 4, DOWN: 5, LEFT: 6, RIGHT: 7 } as const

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

function mapKey(raw: string): number | null {
  const key = raw.length === 1 ? raw.toLowerCase() : raw
  return key in KEY_MAP ? KEY_MAP[key] : null
}

// ── 隐藏房间 ────────────────────────────────────────────────────────
// 「上上下下左左右右」。它不是 NES 的按键，是这间屋子的门。
const SECRET_SEQ = ["up", "up", "down", "down", "left", "right", "left", "right"] as const

// 水面占比超过这个值才算「这一关有水」。第一关的水大概覆盖下半屏两成半。
const WATER_THRESHOLD = 0.08

// 玩家 Y 坐标在 RAM $01（魂斗罗 U 版）：站在开局岩台上是 100，
// 掉进水里稳定在 212。
//
// 两个阈值而不是一个：下水线 175、上岸线 130，中间那段是「不确定区」。
// 单阈值会在 175 附近来回抖——贴近水面游一下、跳一下，状态就被翻掉，
// 玩家明明在水里，程序却认为他上岸了，暗号自然按不出来。
const PLAYER_Y_ADDR = 0x01
const SUBMERGED_Y = 175
const SURFACED_Y = 130

function dirOf(raw: string): string | null {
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
const DIR_BY_BTN: Record<number, string> = {
  [BTN.UP]: "up",
  [BTN.DOWN]: "down",
  [BTN.LEFT]: "left",
  [BTN.RIGHT]: "right",
}

/** 帧缓冲是 0x00BBGGRR，魂斗罗的水是一整片高蓝、低红。 */
function isWaterPixel(c: number) {
  const r = c & 0xff
  const g = (c >> 8) & 0xff
  const b = (c >> 16) & 0xff
  return b > 120 && b > g + 28 && g > r
}

/** jsnes 的 loadROM 收的是二进制字符串，不是 ArrayBuffer。 */
function toBinaryString(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  const parts: string[] = []
  for (let i = 0; i < bytes.length; i += chunk) {
    parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk) as unknown as number[]))
  }
  return parts.join("")
}

type Runtime = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nes: any
  running: boolean
  raf: number | null
  credit: number
  last: number
  ring: { data: Float32Array; read: number; write: number; buffered: number }
  audio: { ctx: AudioContext; node: ScriptProcessorNode; gain: GainNode } | null
}

export default function ContraArcade() {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>("loading")
  const [error, setError] = useState<string | null>(null)
  const [bootKey, setBootKey] = useState(0)
  const [secret, setSecret] = useState(false)
  const [inWater, setInWater] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rtRef = useRef<Runtime | null>(null)
  const phaseRef = useRef<Phase>("loading")
  const seqRef = useRef<string[]>([])
  const wetRef = useRef(false)
  // 这一关有没有水。一旦量到过水面就整关记住，不再逐帧重判——
  // 玩家游到画面边缘时水面占比会掉下去，不该因此判定「上岸」。
  const hasWaterRef = useRef(false)
  const wetAtRef = useRef(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const secretCanvasRef = useRef<HTMLCanvasElement>(null)

  const updatePhase = useCallback((next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  // 桌宠右键 → 开窗
  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener("x100:arcade", onOpen)
    return () => window.removeEventListener("x100:arcade", onOpen)
  }, [])

  const startLoop = useCallback(() => {
    const rt = rtRef.current
    if (!rt || rt.running) return
    rt.running = true
    rt.credit = 0
    rt.last = performance.now()

    const tick = (now: number) => {
      const cur = rtRef.current
      if (!cur || !cur.running) return
      try {
        // 累积时间而不是「每个 rAF 走一帧」：显示器是 120Hz 的时候
        // 游戏才不会跟着跑成两倍速。掉帧时最多补五帧，避免雪崩。
        const elapsed = Math.min(100, Math.max(0, now - cur.last))
        cur.last = now
        cur.credit += elapsed
        let count = 0
        while (cur.credit >= FRAME_MS && count < 5) {
          cur.nes.frame()
          cur.credit -= FRAME_MS
          count++
        }
        cur.raf = requestAnimationFrame(tick)
      } catch {
        cur.running = false
        updatePhase("error")
        setError("模拟器异常，重开一下")
      }
    }
    rt.raf = requestAnimationFrame(tick)
  }, [updatePhase])

  const stopPlayback = useCallback(() => {
    const rt = rtRef.current
    if (!rt) return
    rt.running = false
    if (rt.raf) cancelAnimationFrame(rt.raf)
    rt.raf = null
    for (let b = 0; b < 8; b++) rt.nes.buttonUp(1, b)
    const ring = rt.ring
    ring.read = ring.write = ring.buffered = 0
  }, [])

  /** 声音要等用户交互才允许启动，所以每次按键都会顺手把上下文唤醒。 */
  const ensureAudio = useCallback(() => {
    const rt = rtRef.current
    if (!rt) return
    if (rt.audio) {
      if (rt.audio.ctx.state === "suspended") rt.audio.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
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
        const cur = rtRef.current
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
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    updatePhase("loading")
    setError(null)
  }, [updatePhase])

  const togglePause = useCallback(() => {
    if (phaseRef.current === "playing") {
      stopPlayback()
      updatePhase("paused")
    } else if (phaseRef.current === "paused") {
      ensureAudio()
      startLoop()
      updatePhase("playing")
    }
  }, [ensureAudio, startLoop, stopPlayback, updatePhase])

  const restart = useCallback(() => {
    updatePhase("loading")
    setError(null)
    setBootKey((k) => k + 1)
  }, [updatePhase])

  /** 门开了：停掉机器，让那间屋子接管画面。 */
  const enterSecret = useCallback(() => {
    stopPlayback()
    updatePhase("paused")
    seqRef.current = []
    setSecret(true)
  }, [stopPlayback, updatePhase])

  const exitSecret = useCallback(() => {
    setSecret(false)
    ensureAudio()
    startLoop()
    updatePhase("playing")
  }, [ensureAudio, startLoop, updatePhase])

  /** 暗号的一步。键盘和触屏十字键都从这里进，判定逻辑只有一份。
      返回 true 表示这一步把门打开了。 */
  const noteDirection = useCallback(
    (dir: string | null): boolean => {
      if (!dir || secret) return false
      const seq = seqRef.current
      seq.push(dir)
      if (seq.length > SECRET_SEQ.length) seq.shift()
      const matched =
        seq.length === SECRET_SEQ.length && seq.every((token, i) => token === SECRET_SEQ[i])
      // 湿状态本身有滞回，这里再补一道时间窗：万一角色死在水底
      // （坐标会归零、状态来不及翻），也不至于让暗号一直挂着。
      const recentWet = wetRef.current && performance.now() - wetAtRef.current < 20_000
      if (matched && recentWet) {
        enterSecret()
        return true
      }
      return false
    },
    [secret, enterSecret]
  )

  // 打开期间锁页面滚动。顺带的效果是桌宠会读到这个 overflow=hidden，
  // 于是把方向键让给游戏，而不是一边玩一边让相机在地上乱走。
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  // 装载卡带
  useEffect(() => {
    if (!open) return
    let cancelled = false

    const teardown = () => {
      const rt = rtRef.current
      if (!rt) return
      rt.running = false
      if (rt.raf) cancelAnimationFrame(rt.raf)
      if (rt.audio) {
        try {
          rt.audio.ctx.close()
        } catch {
          // 已经关了
        }
      }
      rtRef.current = null
    }

    const boot = async () => {
      try {
        const canvas = canvasRef.current
        if (!canvas) throw new Error("画布还没准备好")
        const ctx = canvas.getContext("2d", { alpha: false })
        if (!ctx) throw new Error("拿不到画布上下文")

        const [mod, res] = await Promise.all([
          import("jsnes"),
          fetch(ROM_URL, { cache: "force-cache" }),
        ])
        if (!res.ok) throw new Error(`卡带读取失败（HTTP ${res.status}）`)
        const rom = toBinaryString(await res.arrayBuffer())
        if (cancelled) return

        // jsnes 打包成 UMD，不同打包器的互操作包装不一样，两种都兜住
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ns = mod as any
        const Jsnes = ns.NES ? ns : ns.default
        if (!Jsnes?.NES) throw new Error("模拟器模块载入异常")

        const image = ctx.createImageData(SCREEN_W, SCREEN_H)
        const ring = { data: new Float32Array(RING_SIZE), read: 0, write: 0, buffered: 0 }
        let frameNo = 0

        const nes = new Jsnes.NES({
          sampleRate: 44100,
          emulateSound: true,
          onFrame: (frame: Uint32Array) => {
            const d = image.data
            for (let i = 0; i < SCREEN_W * SCREEN_H; i++) {
              const c = frame[i]
              const p = i * 4
              d[p] = c & 0xff
              d[p + 1] = (c >> 8) & 0xff
              d[p + 2] = (c >> 16) & 0xff
              d[p + 3] = 255
            }
            ctx.putImageData(image, 0, 0)

            // 每六帧量一次水面：不需要每帧都算，水又不会突然消失。
            if (++frameNo % 6 === 0) {
              let water = 0
              let total = 0
              for (let y = 110; y < SCREEN_H; y += 3) {
                const row = y * SCREEN_W
                for (let x = 0; x < SCREEN_W; x += 3) {
                  total++
                  if (isWaterPixel(frame[row + x])) water++
                }
              }
              const ratio = total ? water / total : 0
              if (ratio > WATER_THRESHOLD) hasWaterRef.current = true

              const playerY = nes.cpu.mem[PLAYER_Y_ADDR]
              // 滞回判定：跌破 175 才算泡进水里，浮回 130 以上才算上岸，
              // 中间留一段缓冲区，水面附近来回蹭不会把状态翻掉。
              let wet = wetRef.current
              if (hasWaterRef.current && playerY > SUBMERGED_Y) wet = true
              else if (playerY < SURFACED_Y) wet = false

              // 只在「进水 / 出水」那一刻挪一次状态，否则就是每帧一次重渲染
              if (wet !== wetRef.current) {
                wetRef.current = wet
                setInWater(wet)
                // 进出水都清空暗号：在岸上按了半截的序列不能留在窗口里，
                // 不然下水后怎么按都凑不齐完整八步。
                seqRef.current = []
                if (wet) wetAtRef.current = performance.now()
              } else if (wet) {
                wetAtRef.current = performance.now()
              }
            }
          },
          onAudioSample: (l: number, r: number) => {
            if (ring.buffered > RING_SIZE - 4) return
            ring.data[ring.write] = l
            ring.write = (ring.write + 1) & (RING_SIZE - 1)
            ring.data[ring.write] = r
            ring.write = (ring.write + 1) & (RING_SIZE - 1)
            ring.buffered += 2
          },
        })

        nes.loadROM(rom)
        nes.frame()

        // 新卡带 = 新关卡，上一局量到的「这关有水」不能带过来
        hasWaterRef.current = false
        wetRef.current = false
        wetAtRef.current = 0
        seqRef.current = []

        if (process.env.NODE_ENV !== "production") {
          ;(window as unknown as Record<string, unknown>).__nes = nes
        }

        rtRef.current = {
          nes,
          running: false,
          raf: null,
          credit: 0,
          last: 0,
          ring,
          audio: null,
        }
        if (cancelled) return
        updatePhase("playing")
        startLoop()
      } catch (err) {
        if (cancelled) return
        updatePhase("error")
        setError(err instanceof Error ? err.message : "卡带载入失败")
      }
    }

    boot()
    return () => {
      cancelled = true
      teardown()
    }
  }, [open, bootKey, startLoop, updatePhase])

  // 键盘。Esc 退出，P 暂停，其余走手柄映射。
  useEffect(() => {
    if (!open) return

    const onDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        if (secret) exitSecret()
        else close()
        return
      }

      // 屋子里只认 Esc，别把方向键再过给已经停了的主机
      if (secret) return

      const lower = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (lower === "p") {
        event.preventDefault()
        togglePause()
        return
      }
      const btn = mapKey(event.key)
      if (btn === null) return
      event.preventDefault()
      if (event.repeat) return

      // 门的暗号：上上下下左左右右。必须在水里，否则只是普通的方向输入。
      if (noteDirection(dirOf(event.key))) return

      ensureAudio()
      rtRef.current?.nes.buttonDown(1, btn)
    }

    const onUp = (event: KeyboardEvent) => {
      const btn = mapKey(event.key)
      if (btn === null) return
      rtRef.current?.nes.buttonUp(1, btn)
    }

    // 窗口失焦时收不到 keyup，不清键会一直朝一个方向跑
    const onBlur = () => {
      const rt = rtRef.current
      if (!rt) return
      for (let b = 0; b < 8; b++) rt.nes.buttonUp(1, b)
    }

    window.addEventListener("keydown", onDown)
    window.addEventListener("keyup", onUp)
    window.addEventListener("blur", onBlur)
    return () => {
      window.removeEventListener("keydown", onDown)
      window.removeEventListener("keyup", onUp)
      window.removeEventListener("blur", onBlur)
    }
  }, [open, secret, close, togglePause, ensureAudio, noteDirection, exitSecret])

  // 屋子里的录像：整帧完整铺上去，不做裁切。降一半采样保留像素感，
  // 但画面内容一点不丢——这是玩家找到的奖励，不该只给他看个局部。
  useEffect(() => {
    if (!secret) return
    const video = videoRef.current
    const canvas = secretCanvasRef.current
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
  }, [secret])

  /** 触屏手柄：按住即手柄按下，松手/取消即抬起。
      用 pointer capture，手指从按钮上滑出去也不会把键卡在按下状态——
      卡住的后果很具体：角色会一直朝一个方向跑，停不下来。 */
  const hold = (btn: number) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      ensureAudio()
      // 先记一步暗号：手机上没有键盘，暗号只能靠这个十字键敲出来。
      // 门开了就把这一下吞掉，不再传给已经停下的主机。
      if (noteDirection(DIR_BY_BTN[btn] ?? null)) return
      rtRef.current?.nes.buttonDown(1, btn)
    },
    onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      rtRef.current?.nes.buttonUp(1, btn)
    },
    onPointerCancel: () => {
      rtRef.current?.nes.buttonUp(1, btn)
    },
  })

  if (!open) return null

  return (
    <div
      className="arcade"
      role="dialog"
      aria-modal="true"
      aria-label="魂斗罗 街机"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="arcade__stage">
        <div className="arcade__bar">
          <p className="arcade__title">
            <b>魂斗罗</b>
            <em>CONTRA · 30命改版</em>
          </p>
          <div className="arcade__actions">
            <button type="button" onClick={restart}>
              重开
            </button>
            <button type="button" onClick={togglePause} disabled={phase === "loading" || phase === "error"}>
              {phase === "paused" ? "继续" : "暂停"}
            </button>
            <button type="button" onClick={close}>
              退出
            </button>
          </div>
        </div>

        <div className="arcade__screen" onPointerDown={ensureAudio}>
          <canvas ref={canvasRef} width={SCREEN_W} height={SCREEN_H} aria-label="魂斗罗游戏画面" />
          <span className="arcade__scanlines" aria-hidden="true" />
          {phase === "loading" && <p className="arcade__veil">装填卡带…</p>}
          {phase === "paused" && <p className="arcade__veil">暂停中 · 按 P 继续</p>}
          {phase === "error" && (
            <div className="arcade__veil arcade__veil--error">
              <p>{error}</p>
              <button type="button" onClick={restart}>
                重试
              </button>
            </div>
          )}

          {inWater && phase === "playing" && !secret && (
            <p className="arcade__whisper">水底好像有门…</p>
          )}
        </div>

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

        <p className="arcade__note">ROM 版权归 KONAMI 所有，此处仅作个人怀旧演示，不作分发。</p>
      </div>

      {secret && (
        <div className="arcade__secret" role="dialog" aria-modal="true" aria-label="隐藏房间">
          <div className="arcade__secret-screen" aria-hidden="true">
            <canvas ref={secretCanvasRef} width={960} height={544} />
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
          <button type="button" className="arcade__secret-exit" onClick={exitSecret}>
            Esc · 回到地面
          </button>
        </div>
      )}
    </div>
  )
}
