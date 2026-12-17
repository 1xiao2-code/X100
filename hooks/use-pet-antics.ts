"use client"

import { useEffect, useState } from "react"

/**
 * 随机卖萌：每隔一段随机时间按权重挑一个小动作，做一小会儿就停下。
 *
 * 两个关键设计：
 *   1. 动作之间有刻意留的「静止」空隙——如果一直动，几秒后就会被眼睛
 *      归类成背景，桌宠就不「活」了。
 *   2. 正在被方向键带着走的时候不插播，走完再说。
 */

/** 卖萌动作的间隔区间（毫秒） */
const MISC_MIN = 8_000
const MISC_MAX = 20_000

export type Antic = "wobble" | "hop" | "blink" | "lookaway" | "shake"

/** weight 是权重，越大越常出现。 */
const ANTICS: { key: Antic; weight: number }[] = [
  { key: "blink", weight: 5 },
  { key: "wobble", weight: 3 },
  { key: "lookaway", weight: 3 },
  { key: "hop", weight: 2 },
  { key: "shake", weight: 1 },
]

/** 每个动作持续多久，结束后归位。 */
const DURATION: Record<Antic, number> = {
  blink: 350,
  wobble: 700,
  lookaway: 900,
  hop: 520,
  shake: 420,
}

interface UsePetAnticsOptions {
  ready: boolean
  /** 行走状态。行走期间跳过卖萌，所以只读 ref，不订阅 state。 */
  walkingRef: React.MutableRefObject<boolean>
  /** blink 动作要复用同一套眨眼动画 */
  onBlink: (double: boolean) => void
}

export function usePetAntics({ ready, walkingRef, onBlink }: UsePetAnticsOptions) {
  const [antic, setAntic] = useState<Antic | null>(null)

  useEffect(() => {
    if (!ready) return

    let timer: number | null = null
    let cleanup: number | null = null

    const roll = () => {
      if (walkingRef.current) {
        timer = window.setTimeout(roll, MISC_MIN + Math.random() * (MISC_MAX - MISC_MIN))
        return
      }

      // 权重随机
      const total = ANTICS.reduce((sum, item) => sum + item.weight, 0)
      let r = Math.random() * total
      let picked: Antic = "blink"
      for (const item of ANTICS) {
        r -= item.weight
        if (r <= 0) {
          picked = item.key
          break
        }
      }

      setAntic(picked)
      if (picked === "blink") onBlink(true)
      cleanup = window.setTimeout(() => setAntic(null), DURATION[picked])

      timer = window.setTimeout(roll, MISC_MIN + Math.random() * (MISC_MAX - MISC_MIN))
    }

    // 开场先安静三秒，别一进站就开始扭
    timer = window.setTimeout(roll, 3_000)

    return () => {
      if (timer) window.clearTimeout(timer)
      if (cleanup) window.clearTimeout(cleanup)
    }
  }, [ready, walkingRef, onBlink])

  return { antic, setAntic }
}
