'use client'

import * as React from 'react'
import {
  AnimatePresence,
  MotionConfig,
  animate as animateValue,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'

/**
 * RotatingText — ported from React Bits (JavaScript + CSS variant).
 *
 * Local adaptations vs. the upstream source:
 *  - `motion/react` imports rewritten to `framer-motion` (same engine, already a dependency).
 *    Upstream ships the standalone `motion` package, which would duplicate the runtime.
 *  - `./RotatingText.css` removed; the `.text-rotate*` rules live in `app/globals.css`.
 *  - Typed for this project's `tsconfig` (strict mode).
 */

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

const segmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null

const splitIntoCharacters = (text: string): string[] =>
  segmenter ? Array.from(segmenter.segment(text), (segment) => segment.segment) : Array.from(text)

type MotionState = Record<string, unknown>

const withFilter = (state: MotionState | undefined, filter: string): MotionState | undefined =>
  state && typeof state === 'object' && !Array.isArray(state) ? { ...state, filter } : state

const LAYOUT_SPRING = { type: 'spring', damping: 25, stiffness: 300 } as const
const WIDTH_SPRING = { type: 'spring', damping: 34, stiffness: 320 } as const
const FLIP_STYLE = { transformOrigin: '50% 50% -0.45em', backfaceVisibility: 'hidden' } as const

type EffectPreset = {
  initial: MotionState
  animate: MotionState
  exit: MotionState
  transition: Record<string, unknown>
  exitTransition?: Record<string, unknown>
}

type EffectName = 'slide' | 'flip' | 'blur' | 'scale' | 'drop'

const EFFECTS: Record<EffectName, (up: boolean) => EffectPreset> = {
  slide: (up) => ({
    initial: { y: up ? '100%' : '-100%', opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: up ? '-120%' : '120%', opacity: 0 },
    transition: { type: 'spring', damping: 25, stiffness: 300 },
  }),
  flip: (up) => ({
    initial: { rotateX: up ? -90 : 90, opacity: 0, transformPerspective: 480 },
    animate: { rotateX: 0, opacity: 1, transformPerspective: 480 },
    exit: { rotateX: up ? 90 : -90, opacity: 0, transformPerspective: 480 },
    transition: { type: 'tween', duration: 0.6, ease: [0.34, 1.4, 0.64, 1] },
    exitTransition: { type: 'tween', duration: 0.32, ease: [0.5, 0, 0.75, 0] },
  }),
  blur: (up) => ({
    initial: { y: up ? '45%' : '-45%', opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: up ? '-45%' : '45%', opacity: 0 },
    transition: { type: 'tween', duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  }),
  scale: (up) => ({
    initial: { scale: up ? 0.35 : 1.7, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: up ? 1.7 : 0.35, opacity: 0 },
    transition: { type: 'spring', damping: 17, stiffness: 240 },
  }),
  drop: () => ({
    initial: { y: '-110%', opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: '110%', opacity: 0 },
    transition: { type: 'spring', damping: 18, stiffness: 320, mass: 0.9 },
    exitTransition: { type: 'tween', duration: 0.3, ease: [0.55, 0, 1, 0.45] },
  }),
}

/** Picks black or white text for a given background, based on relative luminance. */
const readableText = (color?: string): string | undefined => {
  const value = String(color ?? '').trim()
  let rgb: number[] | null = null

  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (hex) {
    const digits = hex[1].length < 6 ? [...hex[1].slice(0, 3)].map((c) => c + c).join('') : hex[1].slice(0, 6)
    rgb = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16))
  } else {
    const fn = value.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
    if (fn) rgb = fn.slice(1, 4).map(Number)
  }

  if (!rgb) return undefined

  const [r, g, b] = rgb.map((channel) => {
    const c = Math.min(Math.max(channel / 255, 0), 1)
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#0b0b0c' : '#ffffff'
}

export type RotatingTextHandle = {
  next: () => void
  previous: () => void
  jumpTo: (index: number) => void
  reset: () => void
}

export interface RotatingTextProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children' | 'onNext'> {
  texts?: string[]
  effect?: EffectName
  direction?: 'up' | 'down'
  highlight?: boolean
  highlightColor?: string
  rotationInterval?: number
  blur?: number
  staggerDuration?: number
  staggerFrom?: 'first' | 'last' | 'center' | 'random' | number
  splitBy?: 'characters' | 'words' | 'lines' | (string & {})
  loop?: boolean
  auto?: boolean
  pauseOnHover?: boolean
  initial?: MotionState
  animate?: MotionState
  exit?: MotionState
  transition?: Record<string, unknown>
  animatePresenceMode?: 'wait' | 'sync'
  animatePresenceInitial?: boolean
  onNext?: (index: number) => void
  mainClassName?: string
  splitLevelClassName?: string
  elementLevelClassName?: string
  style?: React.CSSProperties
}

const RotatingText = React.forwardRef<RotatingTextHandle, RotatingTextProps>((props, ref) => {
  const {
    texts = [],
    transition,
    initial,
    animate,
    exit,
    effect = 'slide',
    direction = 'up',
    highlight = false,
    highlightColor = '#a855f7',
    animatePresenceMode = 'wait',
    animatePresenceInitial = false,
    rotationInterval = 2000,
    staggerDuration = 0,
    staggerFrom = 'first',
    loop = true,
    auto = true,
    pauseOnHover = false,
    blur = 0,
    splitBy = 'characters',
    onNext,
    onMouseEnter,
    onMouseLeave,
    mainClassName,
    splitLevelClassName,
    elementLevelClassName,
    style,
    ...rest
  } = props

  const [currentTextIndex, setCurrentTextIndex] = React.useState(0)
  const [hovered, setHovered] = React.useState(false)
  const indexRef = React.useRef(0)
  const onNextRef = React.useRef(onNext)
  onNextRef.current = onNext

  const contentRef = React.useRef<HTMLSpanElement>(null)
  const width = useMotionValue<string | number>('auto')
  const reduceMotion = useReducedMotion()

  const lastIndex = Math.max(texts.length - 1, 0)
  const activeIndex = Math.min(currentTextIndex, lastIndex)

  const elements = React.useMemo(() => {
    const currentText = texts[activeIndex] ?? ''

    if (splitBy === 'characters') {
      const words = currentText.split(' ')
      return words.map((word, i) => ({
        characters: splitIntoCharacters(word),
        needsSpace: i !== words.length - 1,
      }))
    }
    if (splitBy === 'words') {
      return currentText.split(' ').map((word, i, arr) => ({
        characters: [word],
        needsSpace: i !== arr.length - 1,
      }))
    }
    if (splitBy === 'lines') {
      return currentText.split('\n').map((line, i, arr) => ({
        characters: [line],
        needsSpace: i !== arr.length - 1,
      }))
    }

    return currentText.split(splitBy).map((part, i, arr) => ({
      characters: [part],
      needsSpace: i !== arr.length - 1,
    }))
  }, [texts, activeIndex, splitBy])

  const order = React.useMemo(() => {
    const total = elements.reduce((sum, word) => sum + word.characters.length, 0)
    const shuffled = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5)
    return { total, shuffled }
  }, [elements])

  const getStaggerDelay = (index: number) => {
    const { total, shuffled } = order
    if (staggerFrom === 'first') return index * staggerDuration
    if (staggerFrom === 'last') return (total - 1 - index) * staggerDuration
    if (staggerFrom === 'center') return Math.abs(Math.floor(total / 2) - index) * staggerDuration
    if (staggerFrom === 'random') return shuffled[index] * staggerDuration
    return Math.abs(Number(staggerFrom) - index) * staggerDuration
  }

  const goTo = React.useCallback((index: number) => {
    if (index === indexRef.current) return
    indexRef.current = index
    setCurrentTextIndex(index)
    onNextRef.current?.(index)
  }, [])

  const next = React.useCallback(() => {
    const current = Math.min(indexRef.current, lastIndex)
    goTo(current < lastIndex ? current + 1 : loop ? 0 : current)
  }, [lastIndex, loop, goTo])

  const previous = React.useCallback(() => {
    const current = Math.min(indexRef.current, lastIndex)
    goTo(current > 0 ? current - 1 : loop ? lastIndex : current)
  }, [lastIndex, loop, goTo])

  const jumpTo = React.useCallback(
    (index: number) => goTo(Math.max(0, Math.min(index, lastIndex))),
    [lastIndex, goTo],
  )

  const reset = React.useCallback(() => goTo(0), [goTo])

  React.useImperativeHandle(ref, () => ({ next, previous, jumpTo, reset }), [next, previous, jumpTo, reset])

  const paused = pauseOnHover && hovered

  React.useEffect(() => {
    if (!auto || paused) return
    const timeoutId = setTimeout(next, rotationInterval)
    return () => clearTimeout(timeoutId)
  }, [next, rotationInterval, auto, paused, activeIndex])

  useIsomorphicLayoutEffect(() => {
    const content = contentRef.current
    if (!highlight || !content) {
      width.set('auto')
      return undefined
    }

    let controls: { stop: () => void } | null = null
    let settled = false

    const fit = () => {
      const target = content.offsetWidth + 1
      controls?.stop()
      if (!settled || reduceMotion) {
        settled = true
        width.set(target)
        return
      }
      // framer-motion animates MotionValue targets of any shape at runtime.
      controls = animateValue(width as never, target as never, WIDTH_SPRING as never) as unknown as {
        stop: () => void
      }
    }

    fit()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    observer?.observe(content)

    return () => {
      observer?.disconnect()
      controls?.stop()
    }
  }, [highlight, reduceMotion, width])

  const handleMouseEnter = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (pauseOnHover) setHovered(true)
    onMouseEnter?.(event)
  }

  const handleMouseLeave = (event: React.MouseEvent<HTMLSpanElement>) => {
    setHovered(false)
    onMouseLeave?.(event)
  }

  const preset = (EFFECTS[effect] ?? EFFECTS.slide)(direction !== 'down')
  const blurAmount = blur > 0 ? blur : effect === 'blur' ? 10 : 0
  const enterState = initial ?? preset.initial
  const restState = animate ?? preset.animate
  const leaveState = exit ?? preset.exit
  const charTransition = transition ?? preset.transition
  const exitTransition = transition || exit ? null : preset.exitTransition
  const enterFrom = blurAmount > 0 ? withFilter(enterState, `blur(${blurAmount}px)`) : enterState
  const enterTo = blurAmount > 0 ? withFilter(restState, 'blur(0px)') : restState
  const leaveTo = blurAmount > 0 ? withFilter(leaveState, `blur(${blurAmount}px)`) : leaveState
  const charStyle = effect === 'flip' ? FLIP_STYLE : undefined

  const blockStyle = highlight
    ? { ...style, width, backgroundColor: highlightColor, color: readableText(highlightColor) ?? style?.color }
    : style

  const presence = (
    <AnimatePresence mode={animatePresenceMode} initial={animatePresenceInitial}>
      <motion.span
        key={activeIndex}
        className={cn(splitBy === 'lines' ? 'text-rotate-lines' : 'text-rotate')}
        layout={!highlight}
        aria-hidden="true"
      >
        {elements.map((wordObj, wordIndex, array) => {
          const previousCharsCount = array
            .slice(0, wordIndex)
            .reduce((sum, word) => sum + word.characters.length, 0)

          return (
            <span key={wordIndex} className={cn('text-rotate-word', splitLevelClassName)}>
              {wordObj.characters.map((char, charIndex) => {
                const delay = getStaggerDelay(previousCharsCount + charIndex)
                return (
                  <motion.span
                    key={charIndex}
                    initial={enterFrom as never}
                    animate={enterTo as never}
                    exit={
                      exitTransition
                        ? ({ ...leaveTo, transition: { ...exitTransition, delay } } as never)
                        : (leaveTo as never)
                    }
                    transition={{ ...charTransition, delay } as never}
                    className={cn('text-rotate-element', elementLevelClassName)}
                    style={charStyle}
                  >
                    {char}
                  </motion.span>
                )
              })}
              {wordObj.needsSpace && <span className="text-rotate-space"> </span>}
            </span>
          )
        })}
      </motion.span>
    </AnimatePresence>
  )

  return (
    <MotionConfig reducedMotion="user">
      <motion.span
        className={cn('text-rotate', highlight && 'text-rotate-highlight', mainClassName)}
        {...(rest as React.ComponentProps<typeof motion.span>)}
        style={blockStyle as React.CSSProperties}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        layout={!highlight}
        transition={(transition ?? LAYOUT_SPRING) as never}
      >
        <span className="text-rotate-sr-only">{texts[activeIndex]}</span>
        {highlight ? (
          <span ref={contentRef} className="text-rotate-highlight-content">
            {presence}
          </span>
        ) : (
          presence
        )}
      </motion.span>
    </MotionConfig>
  )
})

RotatingText.displayName = 'RotatingText'

export default RotatingText
