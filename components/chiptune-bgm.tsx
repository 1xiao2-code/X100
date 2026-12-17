"use client"

import { useEffect, useRef, useState } from "react"

/**
 * 8-bit 背景音乐 + 左下角 SND 开关。
 *
 * 不加载任何音频文件：整首曲子由 Web Audio 实时合成——方波主旋律、
 * 三角波贝斯与琶音、滤波噪声打点，四声道循环 8 小节（Am–F–C–G），
 * 112 BPM，一次循环约 17 秒。
 *
 * 浏览器禁止无交互自动出声，所以监听第一次 pointerdown / keydown /
 * touchstart，在那一刻创建 AudioContext 并淡入。静音偏好写进
 * localStorage（键 x100:bgm-muted），下次打开保持。
 * 切到后台会停，回到前台且未静音时从当前小节接着放。
 */

const STORAGE_KEY = "x100:bgm-muted"
const BPM = 112
const STEP = 60 / BPM / 2 // 一个八分音符的秒数 ≈ 0.268s
const STEPS = 64 // 8 小节 × 8 个八分音符
const MASTER = 0.7

const midiToFreq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

// 和声进行：Am · Am · F · F · C · C · G · G
// 每小节给出贝斯根音与琶音用的三个和弦音（MIDI）。
const BARS: { bass: number; arp: [number, number, number] }[] = [
  { bass: 45, arp: [69, 72, 76] }, // Am: A2 | A4 C5 E5
  { bass: 45, arp: [69, 72, 76] },
  { bass: 41, arp: [65, 69, 72] }, // F : F2 | F4 A4 C5
  { bass: 41, arp: [65, 69, 72] },
  { bass: 48, arp: [64, 67, 72] }, // C : C3 | E4 G4 C5
  { bass: 48, arp: [64, 67, 72] },
  { bass: 43, arp: [67, 71, 74] }, // G : G2 | G4 B4 D5
  { bass: 43, arp: [67, 71, 74] },
]

// 主旋律：8 小节 × 8 个八分音符（A 自然小调，全部落在和弦音/经过音上）
const LEAD: (number | null)[] = [
  // Am
  76, 69, 72, 76, 74, 72, 71, 72,
  // Am
  69, 72, 76, 81, 79, 76, 74, 76,
  // F
  77, 72, 69, 72, 77, 76, 74, 72,
  // F
  69, 72, 77, 81, 79, 77, 76, 74,
  // C
  76, 79, 76, 74, 72, 74, 76, 79,
  // C
  76, 74, 72, 76, 79, 76, 74, 72,
  // G
  74, 71, 67, 71, 74, 76, 74, 71,
  // G
  67, 71, 74, 79, 76, 74, 71, 69,
]

// 琶音每小节取用和弦音的顺序
const ARP_ORDER = [0, 1, 2, 1, 0, 1, 2, 1]

// 贝斯每小节的偏移：0 根音 / 7 五度 / 12 高八度 / null 休止
const BASS_PATTERN: (number | null)[] = [0, null, null, 7, null, 0, null, 12]

type Engine = {
  start: () => Promise<void>
  stop: () => void
  dispose: () => void
}

function createEngine(): Engine | null {
  const AudioCtor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null

  let ctx: AudioContext
  try {
    ctx = new AudioCtor()
  } catch {
    return null
  }

  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // 一小段白噪声，剪成几十毫秒的「嚓」当高频打点
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate)
  const noiseData = noise.getChannelData(0)
  for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1

  let timer: number | null = null
  let step = 0
  let nextTime = 0
  let disposed = false

  const voice = (
    type: OscillatorType,
    midi: number,
    t: number,
    dur: number,
    peak: number,
    attack = 0.006
  ) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(midiToFreq(midi), t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(peak, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(gain)
    gain.connect(master)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  const hat = (t: number) => {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = "highpass"
    hp.frequency.value = 5200
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.05, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
    src.connect(hp)
    hp.connect(g)
    g.connect(master)
    src.start(t)
    src.stop(t + 0.05)
  }

  const scheduleStep = (i: number, t: number) => {
    const bar = Math.floor(i / 8)
    const pos = i % 8
    const chord = BARS[bar]

    // 主旋律：50% 占空比方波
    const lead = LEAD[i]
    if (lead != null) voice("square", lead, t, STEP * 0.86, 0.085)

    // 琶音：柔一点的三角波，每拍一个和弦音
    voice("triangle", chord.arp[ARP_ORDER[pos]], t, STEP * 0.58, 0.06)

    // 贝斯：三角波打底 + 一丝方波增加颗粒（小喇叭上也听得到）
    const offset = BASS_PATTERN[pos]
    if (offset != null) {
      const note = chord.bass + offset
      voice("triangle", note, t, STEP * 1.05, 0.2)
      voice("square", note, t, STEP * 0.9, 0.026)
    }

    // 反拍打点
    if (pos === 2 || pos === 6) hat(t)
  }

  const tick = () => {
    if (disposed || ctx.state !== "running") return
    // 从后台回来时间差过大时，别补播漏掉的音符
    if (nextTime < ctx.currentTime - 0.25) nextTime = ctx.currentTime + 0.06
    while (nextTime < ctx.currentTime + 0.12) {
      scheduleStep(step, nextTime)
      nextTime += STEP
      step = (step + 1) % STEPS
    }
  }

  const start = async () => {
    if (disposed) return
    if (ctx.state !== "running") {
      await ctx.resume()
    }
    if (timer !== null) return
    nextTime = ctx.currentTime + 0.18
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), ctx.currentTime)
    master.gain.linearRampToValueAtTime(MASTER, ctx.currentTime + 0.7)
    tick()
    timer = window.setInterval(tick, 25)
  }

  const stop = () => {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
    if (ctx.state === "running") {
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03)
    }
  }

  const dispose = () => {
    disposed = true
    stop()
    void ctx.close().catch(() => {})
  }

  return { start, stop, dispose }
}

export default function ChiptuneBgm() {
  const [muted, setMuted] = useState(false)
  const engineRef = useRef<Engine | null>(null)
  const mutedRef = useRef(false)
  const unlockedRef = useRef(false)

  // 读上次的静音偏好（默认开）
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === "1") {
        mutedRef.current = true
        setMuted(true)
      }
    } catch {
      /* 隐私模式下 localStorage 可能不可用，忽略 */
    }
  }, [])

  // 首次交互解锁并开始播放
  useEffect(() => {
    const begin = async () => {
      if (mutedRef.current) return
      if (!engineRef.current) engineRef.current = createEngine()
      try {
        await engineRef.current?.start()
      } catch {
        /* 被浏览器策略拦住就静默失败，下次交互再试 */
      }
    }

    const unlock = () => {
      if (unlockedRef.current) return
      unlockedRef.current = true
      window.removeEventListener("pointerdown", unlock, true)
      window.removeEventListener("keydown", unlock, true)
      window.removeEventListener("touchstart", unlock, true)
      void begin()
    }

    window.addEventListener("pointerdown", unlock, true)
    window.addEventListener("keydown", unlock, true)
    window.addEventListener("touchstart", unlock, true)

    return () => {
      window.removeEventListener("pointerdown", unlock, true)
      window.removeEventListener("keydown", unlock, true)
      window.removeEventListener("touchstart", unlock, true)
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  // 切到后台暂停，回来接着放
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        engineRef.current?.stop()
      } else if (!mutedRef.current && unlockedRef.current) {
        void engineRef.current?.start().catch(() => {})
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])

  const toggle = async () => {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
    } catch {
      /* ignore */
    }

    if (next) {
      engineRef.current?.stop()
      return
    }

    // 取消静音：这也是用户手势，可以直接起播
    unlockedRef.current = true
    if (!engineRef.current) engineRef.current = createEngine()
    try {
      await engineRef.current?.start()
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      className="snd-toggle"
      data-on={!muted}
      aria-pressed={!muted}
      aria-label={muted ? "开启背景音乐" : "关闭背景音乐"}
      title={muted ? "打开 8-bit 背景音乐" : "静音"}
      onClick={toggle}
    >
      <span className="snd-toggle__eq" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="snd-toggle__label">SND</span>
    </button>
  )
}
