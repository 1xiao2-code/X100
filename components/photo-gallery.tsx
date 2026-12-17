"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import PhotoAlbum from "react-photo-album"
import "react-photo-album/masonry.css"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import type { Photo } from "@/lib/types"
import PhotoLightbox from "./photo-lightbox"

/**
 * 作品集的瀑布流相册。
 *
 * 这个组件只做三件事：过滤脏数据、把 Photo 转成 PhotoAlbum 需要的形状、
 * 管住「灯箱开在第几张」。
 *
 * 曾经它同时装着 90 行内联 <style jsx global>、整套灯箱交互、
 * 一份把 metadata 清空的数据转换。样式现在在 globals.css 第 5 段，
 * 灯箱在 photo-lightbox.tsx，转换收在下面的 toAlbumPhoto 里。
 */

interface PhotoGalleryProps {
  photos: Photo[]
  className?: string
}

interface AlbumPhoto {
  src: string
  width: number
  height: number
  alt: string
  key: string
  /** 原始数据，渲染层要读 metadata */
  source: Photo
}

/**
 * 把一张 Photo 转成 PhotoAlbum 的条目。
 *
 * 注意 metadata 是原样带过去的：之前这里新建了一个空 metadata 对象
 * 盖掉真实数据，导致灯箱里永远是「还没有留下参数」——
 * lib/collections 里那份 Pixel Renderer 9000 的参数一次都没显示过。
 */
function toAlbumPhoto(photo: Photo): AlbumPhoto {
  return {
    src: photo.src,
    width: photo.width,
    height: photo.height,
    alt: photo.alt || "照片",
    key: photo.id,
    source: photo,
  }
}

/**
 * 单张照片。
 *
 * v3 的 `render.photo` 替换的是**整个照片元素**，不是只换里面的 <img>：
 * 库自带的、带 padding 和宽高的 `.react-photo-album--photo` 会被整个顶掉。
 * 之前这里返回一个 `h-full` 的 div，父级（track）没有高度，于是每张图
 * 都塌成 0 高，控制台一直报 `has "fill" and a height value of 0`。
 *
 * 所以尺寸必须自己给：宽高从渲染上下文里取，直接喂给 next/image 的
 * width/height，让图片用自身比例撑开容器，而不是靠父级高度。
 * 8px 内边距对应库的 `padding={8}`，去掉后列间距会消失。
 */
function AlbumPhotoCell({
  photo,
  width,
  height,
  onOpen,
}: {
  photo: AlbumPhoto
  width: number
  height: number
  onOpen: () => void
}) {
  const [failed, setFailed] = useState(false)
  const meta = photo.source.metadata

  return (
    <div
      className="group w-full cursor-pointer p-2 transition-transform duration-300 hover:scale-[1.02]"
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onOpen()
        }
      }}
    >
      {failed ? (
        <div className="flex h-40 w-full items-center justify-center bg-muted text-muted-foreground text-xs">
          图片加载失败
        </div>
      ) : (
        <div className="photo-scan relative overflow-hidden border-2 border-[hsl(var(--neon)/0.45)] shadow-[0_0_0_1px_hsl(var(--background)/0.6),0_0_12px_-3px_hsl(var(--neon)/0.5)]">
          <Image
            src={photo.src}
            alt={photo.alt}
            width={width}
            height={height}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="block h-auto w-full object-cover"
            onError={() => setFailed(true)}
            quality={85}
          />

          {/* 悬停信息层。放在每张照片自己的容器里，而不是像以前那样
              在网格外再铺 N 个 inset-0 的绝对定位块——那些块全叠在同一位置，
              只有最后一个能看见。 */}
          <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="min-w-0">
              <p className="text-white text-sm mb-1 truncate">{photo.alt}</p>
              {meta?.camera ? (
                <p className="text-white/65 text-xs truncate">{meta.camera}</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function PhotoGallery({ photos, className }: PhotoGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const validPhotos = useMemo(
    () => photos.filter((photo) => Boolean(photo.src && photo.width && photo.height)),
    [photos],
  )

  const albumPhotos = useMemo(() => validPhotos.map(toAlbumPhoto), [validPhotos])

  if (validPhotos.length === 0) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground">
        <p>这个像素世界还没有图</p>
      </div>
    )
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className={cn("relative", className)}>
          <PhotoAlbum
            photos={albumPhotos}
            layout="masonry"
            columns={(containerWidth) => (containerWidth < 768 ? 1 : 3)}
            padding={8}
            spacing={8}
            // react-photo-album v3 把自定义渲染收进了 render 对象，
            // 旧的 renderPhoto prop 已经不存在。
            // 第二个参数才是上下文（photo / index / 渲染尺寸）。
            // key 必须自己带：库是直接 map 我们返回的节点，不会补 key。
            render={{
              photo: (_props, { photo, index, width, height }) => (
                <AlbumPhotoCell
                  key={(photo as AlbumPhoto).key}
                  photo={photo as AlbumPhoto}
                  width={width}
                  height={height}
                  onOpen={() => setLightboxIndex(index)}
                />
              ),
            }}
          />
        </div>
      </motion.div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={validPhotos}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  )
}
