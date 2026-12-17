"use client"

import { useCallback, useEffect, useRef } from "react"
import Image from "next/image"
import { X, ChevronLeft, ChevronRight, Camera } from "lucide-react"
import type { Photo } from "@/lib/types"

/**
 * 全屏看图。
 *
 * 从 photo-gallery 里拆出来的原因很实际：灯箱自己有键盘监听、缩略图
 * 自动滚动、点击左右三分之一切换、body 滚动锁四件事，和「把照片排成
 * 瀑布流」没有半点关系。混在一个组件里时，改缩略图宽度要先在两百行
 * JSX 里找到那个 useEffect。
 *
 * 数据进来就是干净的 Photo[]，这里不负责过滤和兜底 —— 调用方保证。
 */

/** 缩略图边长 + 左右外边距，用于把当前张滚到可视区中间。 */
const THUMB_SIZE = 70
const THUMB_MARGIN = 4
const THUMB_PITCH = THUMB_SIZE + THUMB_MARGIN * 2

interface PhotoLightboxProps {
  photos: Photo[]
  /** 当前展示的照片下标 */
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
}

export default function PhotoLightbox({
  photos,
  index,
  onIndexChange,
  onClose,
}: PhotoLightboxProps) {
  const lightboxRef = useRef<HTMLDivElement>(null)
  const thumbnailsRef = useRef<HTMLDivElement>(null)

  const total = photos.length
  const current = photos[index] ?? photos[0]

  const goToPrevious = useCallback(() => {
    onIndexChange(index === 0 ? total - 1 : index - 1)
  }, [index, total, onIndexChange])

  const goToNext = useCallback(() => {
    onIndexChange(index === total - 1 ? 0 : index + 1)
  }, [index, total, onIndexChange])

  // 打开期间锁住页面滚动，关闭时还原成打开前的值
  // （不是写死 "auto"——页面本来可能就有别的值）。
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // 键盘：Esc 关，左右切
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
      if (event.key === "ArrowLeft") goToPrevious()
      if (event.key === "ArrowRight") goToNext()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose, goToPrevious, goToNext])

  // 让当前张的缩略图停在条带中间
  useEffect(() => {
    const strip = thumbnailsRef.current
    if (!strip) return
    strip.scrollTo({
      left: index * THUMB_PITCH - strip.clientWidth / 2 + THUMB_PITCH / 2,
      behavior: "smooth",
    })
  }, [index])

  // 点背景：左三分之一上一张，右三分之一下一张，中间不动
  const handleBackgroundClick = (event: React.MouseEvent) => {
    if (event.target !== event.currentTarget) return
    const rect = lightboxRef.current?.getBoundingClientRect()
    if (!rect) return

    const x = event.clientX - rect.left
    if (x < rect.width / 3) goToPrevious()
    else if (x > (rect.width * 2) / 3) goToNext()
  }

  const meta = current.metadata
  const specs = [
    meta?.focalLength,
    meta?.aperture,
    meta?.shutterSpeed,
    meta?.iso ? `ISO ${meta.iso}` : "",
  ].filter(Boolean)

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center">
      <button
        className="absolute top-4 right-4 text-white p-2 rounded-full bg-black/20 hover:bg-black/40 transition-colors z-30"
        onClick={onClose}
        aria-label="关闭"
      >
        <X size={24} />
      </button>

      {/* 主图 */}
      <div
        ref={lightboxRef}
        className="relative w-full h-[calc(100%-120px)] flex items-center justify-center p-4 cursor-pointer"
        onClick={handleBackgroundClick}
      >
        <div className="relative max-h-full max-w-[90vw] z-10">
          <Image
            src={current.src}
            alt={current.alt || "照片"}
            width={current.width}
            height={current.height}
            className="max-h-[calc(100vh-180px)] max-w-[90vw] object-contain"
            quality={90}
          />

          <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-4 text-white">
            <div className="flex justify-between items-center mt-2">
              <p className="text-sm text-white/70">
                {index + 1} / {total}
              </p>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Camera size={14} />
                <span>X100 像素渲染</span>
                {specs.length > 0 ? (
                  <span>· {specs.join(" · ")}</span>
                ) : (
                  <span>· 这个像素世界还没有留下参数</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 缩略图条带 */}
      <div className="relative w-full h-[100px] bg-black/50 flex items-center justify-center">
        <button
          className="absolute left-2 z-10 text-white p-2 rounded-full bg-black/20 hover:bg-black/40 transition-colors"
          onClick={goToPrevious}
          aria-label="上一张"
        >
          <ChevronLeft size={20} />
        </button>

        <div
          ref={thumbnailsRef}
          className="flex overflow-x-auto hide-scrollbar py-3 px-12 max-w-full"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onIndexChange(i)}
              aria-label={`第 ${i + 1} 张`}
              aria-current={i === index}
              className={`relative flex-shrink-0 mx-1 cursor-pointer transition-all duration-200 ${
                i === index
                  ? "border-2 border-white scale-110 z-10"
                  : "border border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <div className="w-[70px] h-[70px] relative">
                <Image
                  src={photo.src}
                  alt={`第 ${i + 1} 张缩略图`}
                  fill
                  className="object-cover rounded"
                  sizes="70px"
                  quality={50}
                />
              </div>
              {i === index && (
                <div className="absolute inset-0 bg-white/20 rounded pointer-events-none" />
              )}
            </button>
          ))}
        </div>

        <button
          className="absolute right-2 z-10 text-white p-2 rounded-full bg-black/20 hover:bg-black/40 transition-colors"
          onClick={goToNext}
          aria-label="下一张"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  )
}
