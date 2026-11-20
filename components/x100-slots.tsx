"use client"

import { useEffect, useState } from "react"

/**
 * Shared clock for everything X100 says.
 *
 * Two components speak in this voice: the readout in the hero and the camera
 * that sits in the corner. They must never disagree about what time it is, so
 * the six slices of the day, their copy and their colour temperature all live
 * here and are imported by both.
 *
 * The speaker is the camera, not the photographer — X100 has no memories to
 * invent, only an opinion about light, which keeps the copy honest. Every
 * sentence is a plain-words read on the current hour, so nothing here can be
 * caught lying the way a fake "I was up at six shooting the river" would.
 *
 * Time is read from the visitor's own clock inside an effect. Rendering it on
 * the server would bake in the build server's timezone and produce a hydration
 * mismatch the moment someone opened the site from another country.
 */

export type Slot = {
  id: string
  /** Inclusive start hour in local time. The list must stay sorted ascending. */
  from: number
  kicker: string
  note: string
  /** Colour temperature for this slice of the day. Drives frame + ticks. */
  tint: string
  icon: React.ReactNode
}

/** Shared stroke settings live on the <svg> root so each path stays one line. */
function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const SLOTS: Slot[] = [
  {
    id: "dawn",
    from: 5,
    kicker: "清晨",
    note: "起这么早。光也醒了。",
    tint: "#7dd3fc",
    icon: (
      <Icon>
        <path d="M3 17h18" />
        <path d="M7.5 17a4.5 4.5 0 0 1 9 0" />
        <path d="M12 5v2" />
        <path d="M5.6 8.1 7 9.5" />
        <path d="M18.4 8.1 17 9.5" />
      </Icon>
    ),
  },
  {
    id: "morning",
    from: 7,
    kicker: "早安",
    note: "太阳还低，影子最长的时候。",
    tint: "#7df9ff",
    icon: (
      <Icon>
        <circle cx="12" cy="14" r="4" />
        <path d="M12 6v2" />
        <path d="M6.5 9.5 7.9 10.9" />
        <path d="M17.5 9.5 16.1 10.9" />
      </Icon>
    ),
  },
  {
    id: "midday",
    from: 11,
    kicker: "正午",
    note: "光太硬。四点之前不必出门。",
    tint: "#94a3b8",
    icon: (
      <Icon>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
      </Icon>
    ),
  },
  {
    id: "afternoon",
    from: 14,
    kicker: "午后",
    note: "城市开始软下来。",
    tint: "#d97706",
    icon: (
      <Icon>
        <path d="M3 18h18" />
        <path d="M8 18a4 4 0 0 1 8 0" />
        <path d="M17.5 8 19.3 6.8" />
        <path d="M15 6.2 15.6 4.3" />
      </Icon>
    ),
  },
  {
    id: "dusk",
    from: 17,
    kicker: "黄金时刻",
    note: "别浪费。",
    tint: "#ea580c",
    icon: (
      <Icon>
        <path d="M3 19h18" />
        <path d="M7 19a5 5 0 0 1 10 0" />
        <path d="M12 4v3" />
        <path d="M6.2 6.8 7.8 8.4" />
        <path d="M17.8 6.8 16.2 8.4" />
      </Icon>
    ),
  },
  {
    id: "night",
    from: 20,
    kicker: "入夜",
    note: "看看今天拍到了什么。",
    tint: "#6366f1",
    icon: (
      <Icon>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5Z" />
        <circle cx="6" cy="6" r="0.7" fill="currentColor" stroke="none" />
        <circle cx="9" cy="3.6" r="0.5" fill="currentColor" stroke="none" />
      </Icon>
    ),
  },
]

/**
 * Last slot whose start hour has passed. Hours before the first slot (00–04)
 * and after the last (21–23) both resolve to night, which is why the wrap-around
 * needs no branch of its own.
 */
export function resolveSlot(hour: number) {
  let index = SLOTS.length - 1
  for (let i = 0; i < SLOTS.length; i++) {
    if (hour >= SLOTS[i].from) index = i
  }
  return index
}

/**
 * The six-slot scale under a readout. These are real radio inputs so the
 * "current hour" state is a `:checked` selector rather than another highlight
 * class — but they are disabled and unlabelled: an instrument, not a control.
 *
 * `name` must differ between instances. Two radio groups sharing a name are one
 * group to the browser, and the hero readout and the corner camera are both on
 * screen at once on the home page.
 */
export function SlotClock({ active, name }: { active: number | null; name: string }) {
  return (
    <fieldset className="x100-clock" aria-hidden="true">
      {SLOTS.map((slot, index) => (
        <span className="x100-clock__cell" key={slot.id}>
          <input
            type="radio"
            name={name}
            id={`${name}-${slot.id}`}
            className="x100-clock__radio"
            checked={active === index}
            disabled
            readOnly
            tabIndex={-1}
          />
          <label htmlFor={`${name}-${slot.id}`} className="x100-clock__dot">
            <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
              <circle cx="8" cy="8" r="6" pathLength={360} />
            </svg>
          </label>
        </span>
      ))}
    </fieldset>
  )
}

/**
 * `active` is null until mounted, which keeps the server render and the first
 * client render identical. Consumers should render an empty shell in that gap.
 */
export function useDaySlot() {
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const sync = () => setActive(resolveSlot(new Date().getHours()))
    sync()
    // The hour can turn while a tab sits open overnight.
    const timer = window.setInterval(sync, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  return { active, slot: active === null ? null : SLOTS[active] }
}
