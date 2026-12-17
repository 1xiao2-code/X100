"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  BTN,
  DIR_BY_BTN,
  FRAME_MS,
  PLAYER_Y_ADDR,
  RING_SIZE,
  ROM_URL,
  SCREEN_H,
  SCREEN_W,
  SECRET_SEQ,
  SUBMERGED_Y,
  SURFACED_Y,
  WATER_THRESHOLD,
  dirOf,
  isWaterPixel,
  mapKey,
  toBinaryString,
  type Phase,
  type Runtime,
} from "./contra-core"
import { ensureAudio as ensureAudioEngine } from "./contra-audio"
import ContraControls, { type Hold } from "./contra-controls"
import ContraSecretRoom from "./contra-secret-room"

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
 *
 * 这个文件只留「状态与生命周期」：装载、跑帧、暂停、暗号判定。
 * 常量与纯函数在 contra-core.ts，声音在 contra-audio.ts，
 * 底部手柄在 contra-controls.tsx，隐藏房间在 contra-secret-room.tsx。
 */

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
  const ensureAudio = useCallback(() => ensureAudioEngine(() => rtRef.current), [])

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

  /** 触屏手柄：按住即手柄按下，松手/取消即抬起。
      用 pointer capture，手指从按钮上滑出去也不会把键卡在按下状态——
      卡住的后果很具体：角色会一直朝一个方向跑，停不下来。 */
  const hold: Hold = (btn) => ({
    onPointerDown: (event) => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      ensureAudio()
      // 先记一步暗号：手机上没有键盘，暗号只能靠这个十字键敲出来。
      // 门开了就把这一下吞掉，不再传给已经停下的主机。
      if (noteDirection(DIR_BY_BTN[btn] ?? null)) return
      rtRef.current?.nes.buttonDown(1, btn)
    },
    onPointerUp: (event) => {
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
      // 整个街机（游戏画面、方向/射击键、重开/暂停/退出、水下秘室）都不参与全局顿帧：
      // 80ms 冻结 + 白闪 + 震屏 + 打击音会打断操作节奏、盖住画面，游戏里只保留它自己的音效与打击感。
      data-no-hitstop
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

        <ContraControls hold={hold} />

        <p className="arcade__note">ROM 版权归 KONAMI 所有，此处仅作个人怀旧演示，不作分发。</p>
      </div>

      {secret && <ContraSecretRoom onExit={exitSecret} />}
    </div>
  )
}
