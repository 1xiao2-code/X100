'use client'

import * as React from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import OptionWheel from '@/components/option-wheel'
import type { Photo } from '@/lib/types'

/**
 * Photo wheel: an arc of thumbnails on the left (OptionWheel) driving a large
 * preview on the right. Only rendered for collections that opt in via
 * `Collection.wheel`.
 */
function useCompactViewport() {
  const [compact, setCompact] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const update = () => setCompact(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return compact
}

export function PhotoWheel({ photos }: { photos: Photo[] }) {
  const valid = React.useMemo(
    () => photos.filter((photo) => Boolean(photo.src && photo.width && photo.height)),
    [photos],
  )

  const [index, setIndex] = React.useState(0)
  const compact = useCompactViewport()

  if (valid.length === 0) return null

  const safeIndex = Math.min(index, valid.length - 1)
  const current = valid[safeIndex]

  return (
    <section id="photo-wheel" className="max-w-7xl mx-auto px-4 md:px-8 pb-24">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl md:text-3xl">Browse the set</h2>
        <p className="text-xs tracking-[0.18em] text-primary-secondary">
          <span className="text-primary">{String(safeIndex + 1).padStart(2, '0')}</span>
          <span className="mx-1 opacity-40">/</span>
          {String(valid.length).padStart(2, '0')}
        </p>
      </div>

      <div className="grid items-center gap-8 md:grid-cols-[minmax(0,330px)_1fr] md:gap-10">
        {/* Large preview */}
        <div className="relative order-1 w-full overflow-hidden rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] md:order-2">
          <div className="relative aspect-[3/2] w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.src}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <Image
                  src={current.src}
                  alt={current.alt || 'Photograph'}
                  fill
                  className="object-contain"
                  sizes="(max-width: 767px) 100vw, 60vw"
                  quality={85}
                  priority={safeIndex === 0}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Arc of thumbnails */}
        <div className="order-2 h-[300px] md:order-1 md:h-[440px]">
          <OptionWheel
            items={valid.map((photo, i) => ({
              src: photo.src,
              alt: photo.alt || `Photo ${i + 1}`,
            }))}
            defaultSelected={0}
            onChange={(nextIndex) => setIndex(nextIndex)}
            itemHeight={compact ? 72 : 104}
            itemWidth={compact ? 136 : 210}
            inset={compact ? 40 : 60}
            pivotOffset={compact ? -60 : -84}
            tilt={7}
            curve={0.8}
            blur={1.6}
            fade={0.22}
            smoothing={260}
            activeColor="#f59e0b"
            side="left"
            loop={false}
            draggable
          />
        </div>
      </div>

      <p className="mt-6 text-sm text-primary-secondary">
        Scroll, drag or use the arrow keys over the thumbnails to change the selected frame.
      </p>
    </section>
  )
}
