'use client'

import * as React from 'react'
import Image from 'next/image'

/**
 * OptionWheel — ported from React Bits (JavaScript + CSS variant).
 *
 * Local adaptations vs. the upstream source:
 *  - `./OptionWheel.css` removed; the `.option-wheel*` rules live in `app/globals.css`.
 *  - `items` is now a list of image descriptors and each option renders a photo
 *    instead of a text label (upstream only rendered `string[]` as text).
 *  - Added `itemHeight`: upstream derived the row height from `fontSize * spacing`,
 *    which only makes sense for text. Images need a pixel height directly.
 *  - Added boundary pass-through on wheel: at the first/last option of a
 *    non-looping wheel the gesture is handed back to the page instead of being
 *    swallowed, so the wheel can't trap the scroll.
 *  - Typed for this project's `tsconfig` (strict mode).
 */

export type WheelItem = {
  src: string
  alt?: string
}

const DEFAULT_ITEMS: WheelItem[] = []

type Config = {
  count: number
  items: WheelItem[]
  rowH: number
  curve: number
  tilt: number
  blur: number
  fade: number
  minOpacity: number
  side: 'left' | 'right'
  loop: boolean
  smoothing: number
  draggable: boolean
  soundUrl: string
  soundVolume: number
}

export interface OptionWheelProps {
  items?: WheelItem[]
  defaultSelected?: number
  onChange?: (index: number, item: WheelItem) => void
  activeColor?: string
  side?: 'left' | 'right'
  /** Row height in px. Overrides the text-based `fontSize * spacing` derivation. */
  itemHeight?: number
  /** Card width in px. */
  itemWidth?: number
  /** Shifts the pivot (the anchored row) up/down in px, to rebalance the arc. */
  pivotOffset?: number
  fontSize?: number
  spacing?: number
  curve?: number
  tilt?: number
  blur?: number
  fade?: number
  minOpacity?: number
  smoothing?: number
  inset?: number
  loop?: boolean
  draggable?: boolean
  soundUrl?: string
  soundVolume?: number
  className?: string
}

const OptionWheel = ({
  items = DEFAULT_ITEMS,
  defaultSelected = 0,
  onChange,
  activeColor = '#f59e0b',
  side = 'left',
  itemHeight,
  itemWidth = 208,
  pivotOffset = 0,
  fontSize = 3,
  spacing = 1.4,
  curve = 1,
  tilt = 6,
  blur = 2,
  fade = 0.25,
  minOpacity = 0.05,
  smoothing = 200,
  inset = 80,
  loop = false,
  draggable = true,
  soundUrl = '',
  soundVolume = 0.5,
  className = '',
}: OptionWheelProps) => {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const itemRefs = React.useRef<Array<HTMLDivElement | null>>([])
  const posRef = React.useRef(defaultSelected)
  const targetRef = React.useRef(defaultSelected)
  const rafRef = React.useRef<number | null>(null)
  const lastRef = React.useRef(0)
  const cfgRef = React.useRef<Config>({} as Config)
  const onChangeRef = React.useRef(onChange)
  const selectedRef = React.useRef(defaultSelected)
  const wheelTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const dragRef = React.useRef<{ y: number; start: number; id: number } | null>(null)
  const dragMovedRef = React.useRef(false)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = React.useRef('')
  const lastTickRef = React.useRef(0)
  const [selectedIndex, setSelectedIndex] = React.useState(defaultSelected)
  const [isDragging, setIsDragging] = React.useState(false)

  const remPx =
    typeof window !== 'undefined'
      ? parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      : 16

  onChangeRef.current = onChange

  cfgRef.current = {
    count: items.length,
    items,
    rowH: Math.max(itemHeight ?? fontSize * spacing * remPx, 1),
    curve,
    tilt,
    blur,
    fade,
    minOpacity,
    side,
    loop,
    smoothing,
    draggable,
    soundUrl,
    soundVolume,
  }

  // Single rAF loop that eases the wheel position toward its target with
  // frame-rate independent exponential smoothing, then lays every option out
  // along the curve based on its distance from the current position.
  const runFrame = React.useCallback((now: number) => {
    const dt = Math.min((now - lastRef.current) / 1000, 0.05)
    lastRef.current = now
    const cfg = cfgRef.current
    const tau = Math.max(cfg.smoothing, 1) / 1000
    const k = 1 - Math.exp(-dt / tau)

    const target = targetRef.current
    const cur = posRef.current
    let next = cur + (target - cur) * k
    const settled = Math.abs(target - next) < 0.001
    if (settled) next = target
    posRef.current = next

    const els = itemRefs.current
    const n = cfg.count
    const mirror = cfg.side === 'right' ? -1 : 1
    // Options sit on a circle whose radius keeps the arc length between two
    // neighbors equal to one row height, so tilt controls how tightly it curls.
    const tiltRad = (cfg.tilt * Math.PI) / 180
    const R = tiltRad > 0.0005 ? cfg.rowH / tiltRad : 0

    for (let i = 0; i < n; i++) {
      const el = els[i]
      if (!el) continue
      let d = i - next
      if (cfg.loop && n > 1) {
        d = ((d % n) + n) % n
        if (d > n / 2) d -= n
      }
      const dist = Math.abs(d)
      let x = 0
      let y = d * cfg.rowH
      let rot = 0
      if (R > 0) {
        const ang = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad))
        y = R * Math.sin(ang)
        x = -mirror * R * (1 - Math.cos(ang)) * cfg.curve
        rot = (mirror * ang * 180) / Math.PI
      }
      el.style.transform = `translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px - 50%)) rotate(${rot.toFixed(3)}deg)`
      el.style.opacity = String(Math.max(cfg.minOpacity, 1 - dist * cfg.fade))
      el.style.filter = cfg.blur > 0 ? `blur(${(dist * cfg.blur).toFixed(2)}px)` : 'none'
      el.style.setProperty('--ow-p', Math.max(0, 1 - Math.min(dist, 1)).toFixed(4))
    }

    rafRef.current = settled ? null : requestAnimationFrame(runFrame)
  }, [])

  const startLoop = React.useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    lastRef.current = performance.now()
    rafRef.current = requestAnimationFrame(runFrame)
  }, [runFrame])

  // Optional tick on selection change, throttled so fast scrolling can't spam
  // it, and with playback failures (e.g. autoplay policies) silently ignored.
  const playTick = React.useCallback(() => {
    const { soundUrl, soundVolume } = cfgRef.current
    if (!soundUrl) return
    const now = performance.now()
    if (now - lastTickRef.current < 70) return
    lastTickRef.current = now
    if (!audioRef.current || audioUrlRef.current !== soundUrl) {
      audioRef.current = new Audio(soundUrl)
      audioRef.current.preload = 'auto'
      audioUrlRef.current = soundUrl
    }
    const audio = audioRef.current
    audio.volume = Math.min(Math.max(soundVolume, 0), 1)
    audio.currentTime = 0
    audio.play()?.catch(() => {})
  }, [])

  const applyTarget = React.useCallback(
    (value: number, snap: boolean) => {
      const cfg = cfgRef.current
      let v = value
      if (!cfg.loop) v = Math.min(Math.max(v, 0), Math.max(cfg.count - 1, 0))
      if (snap) v = Math.round(v)
      targetRef.current = v
      const idx = ((Math.round(v) % cfg.count) + cfg.count) % cfg.count
      if (idx !== selectedRef.current) {
        selectedRef.current = idx
        setSelectedIndex(idx)
        onChangeRef.current?.(idx, cfg.items[idx])
        playTick()
      }
      startLoop()
    },
    [startLoop, playTick],
  )

  // Wheel / touchpad scrolling, registered manually so it can be non-passive.
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const onWheel = (e: WheelEvent) => {
      const cfg = cfgRef.current
      const delta = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY
      // Cap each event at one step so notchy mouse wheels move exactly one
      // option per click, while touchpads still scroll continuously.
      const step = Math.max(-1, Math.min(1, delta / cfg.rowH))
      const nextTarget = targetRef.current + step

      // Hand the gesture back to the page at the ends of a finite wheel,
      // otherwise the wheel becomes a scroll trap on a long album page.
      if (!cfg.loop && cfg.count > 1) {
        const atStart = nextTarget <= 0 && step < 0
        const atEnd = nextTarget >= cfg.count - 1 && step > 0
        if (atStart || atEnd) return
      }

      e.preventDefault()
      applyTarget(nextTarget, false)
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current)
      wheelTimerRef.current = setTimeout(() => applyTarget(targetRef.current, true), 140)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current)
    }
  }, [applyTarget])

  const handlePointerDown = React.useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!cfgRef.current.draggable) return
    dragRef.current = { y: e.clientY, start: targetRef.current, id: e.pointerId }
    dragMovedRef.current = false
    setIsDragging(true)
  }, [])

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current
      if (!drag) return
      const dy = e.clientY - drag.y
      if (!dragMovedRef.current && Math.abs(dy) > 4) {
        dragMovedRef.current = true
        // Capture only once a real drag starts, so plain clicks still reach
        // the items and navigate to them.
        rootRef.current?.setPointerCapture(drag.id)
      }
      if (dragMovedRef.current) applyTarget(drag.start - dy / cfgRef.current.rowH, false)
    },
    [applyTarget],
  )

  const handlePointerEnd = React.useCallback(() => {
    if (!dragRef.current) return
    dragRef.current = null
    setIsDragging(false)
    if (dragMovedRef.current) applyTarget(targetRef.current, true)
  }, [applyTarget])

  const handleItemClick = React.useCallback(
    (index: number) => {
      if (dragMovedRef.current) return
      const cfg = cfgRef.current
      const cur = targetRef.current
      let d = index - (((cur % cfg.count) + cfg.count) % cfg.count)
      if (cfg.loop && cfg.count > 1) {
        if (d > cfg.count / 2) d -= cfg.count
        else if (d < -cfg.count / 2) d += cfg.count
      }
      applyTarget(cur + d, true)
    },
    [applyTarget],
  )

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let delta: number | null = null
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') delta = -1
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') delta = 1
      if (delta == null) return
      e.preventDefault()
      applyTarget(Math.round(targetRef.current) + delta, true)
    },
    [applyTarget],
  )

  React.useEffect(() => {
    applyTarget(targetRef.current, false)
  }, [items, itemHeight, curve, tilt, blur, fade, minOpacity, side, loop, smoothing, applyTarget])

  React.useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      audioRef.current?.pause()
    },
    [],
  )

  const rowHeight = itemHeight ?? fontSize * spacing * remPx

  return (
    <div
      ref={rootRef}
      role="listbox"
      tabIndex={0}
      aria-label="Photo wheel"
      className={`option-wheel${side === 'right' ? ' option-wheel--right' : ''}${isDragging ? ' option-wheel--dragging' : ''}${className ? ` ${className}` : ''}`}
      style={
        {
          '--ow-active-color': activeColor,
          '--ow-inset': `${inset}px`,
          '--ow-item-w': `${itemWidth}px`,
          '--ow-item-h': `${Math.round(rowHeight)}px`,
          '--ow-pivot': `calc(50% + ${pivotOffset}px)`,
        } as React.CSSProperties
      }
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
    >
      {items.map((item, index) => (
        <div
          key={`${item.src}-${index}`}
          ref={(el) => {
            itemRefs.current[index] = el
          }}
          role="option"
          aria-selected={selectedIndex === index}
          aria-label={item.alt || `Photo ${index + 1}`}
          className={`option-wheel__item${selectedIndex === index ? ' option-wheel__item--selected' : ''}`}
          onClick={() => handleItemClick(index)}
        >
          <Image
            src={item.src}
            alt={item.alt || `Photo ${index + 1}`}
            fill
            sizes="(max-width: 768px) 160px, 208px"
            className="option-wheel__image"
            quality={70}
            draggable={false}
          />
          <span className="option-wheel__ring" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}

export default OptionWheel
