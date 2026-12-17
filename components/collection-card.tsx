"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { getVisibleTags } from "@/lib/collections"
import { tagLabel } from "@/lib/labels"
import type { Collection } from "@/lib/types"
import { cardLift, revealAt } from "@/lib/motion"
import { useShutterSound } from "./sound-effects"
import CollectionEyebrow from "./collection-eyebrow"

/**
 * 相册卡片。
 *
 * 之前首页的「精选世界」、/showcase 的分组列表各写了一套几乎一样的卡片
 * （封面 + 渐变遮罩 + 分类眉标 + 标题 + 描述 + 标签 + 箭头），
 * 差异只在图片高度、描边和标签配色。改一处视觉要记得改两遍，
 * 迟早有一边落后。这里把三套形态收敛成一个组件的三个 variant：
 *
 *   banner    首屏大卡，带「精选世界」徽章，用于 /showcase 每组的第一张
 *   highlight 全宽横版，品红描边 + 横向渐变，用于被标记 highlight 的作品集
 *   default   常规竖卡，用于其余所有位置
 */

export type CollectionCardVariant = "banner" | "highlight" | "default"

interface VariantConfig {
  /** 外层网格占位 */
  wrapper: string
  /** 卡片本体描边与阴影 */
  frame: string
  /** 封面容器高度 */
  media: string
  /** 封面 hover 效果 */
  image: string
  /** 渐变遮罩 */
  overlay: string
  /** 文字区内边距 */
  body: string
  /** 眉标配色 */
  eyebrow: "light" | "amber"
  /** 标题字号 */
  title: string
  /** 描述字号与行宽 */
  desc: string
  /** 标签配色 */
  tag: string
  /** 角标文案，null 表示不显示 */
  badge: string | null
  /** 是否显示「进入世界」文字 CTA（banner 用） */
  cta: boolean
}

const VARIANTS: Record<CollectionCardVariant, VariantConfig> = {
  banner: {
    wrapper: "w-full",
    frame: "bg-black shadow-lg border-2 border-neon shadow-[0_0_20px_-6px_hsl(var(--neon)/0.5)]",
    media: "h-[400px] md:h-[500px]",
    image: "group-hover:scale-105 group-hover:opacity-90",
    overlay: "bg-gradient-to-t from-black/90 via-black/50 to-transparent opacity-80 group-hover:opacity-90",
    body: "p-8 md:p-10",
    eyebrow: "light",
    title: "text-3xl md:text-4xl",
    desc: "text-sm md:text-base max-w-2xl",
    tag: "bg-white/20 text-white",
    badge: "精选世界",
    cta: true,
  },
  highlight: {
    wrapper: "md:col-span-2 lg:col-span-3",
    frame: "ring-2 ring-[hsl(var(--neon-2)/0.7)] shadow-[0_0_60px_-14px_rgba(255,77,255,0.55)]",
    media: "h-[280px] md:h-[420px]",
    image: "group-hover:scale-105",
    overlay: "bg-gradient-to-r from-black/90 via-black/55 to-transparent opacity-95",
    body: "p-6 md:p-10 max-w-2xl",
    eyebrow: "amber",
    title: "text-2xl md:text-4xl",
    desc: "text-sm md:text-base line-clamp-2 md:max-w-xl",
    tag: "bg-neon-2/20 text-neon-2 border border-neon-2/30",
    badge: "像素系列",
    cta: false,
  },
  default: {
    wrapper: "",
    frame: "shadow-md border border-border",
    media: "h-80",
    image: "group-hover:scale-110 group-hover:opacity-80",
    overlay: "bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-70 group-hover:opacity-90",
    body: "p-6",
    eyebrow: "light",
    title: "text-2xl",
    desc: "text-sm line-clamp-2",
    tag: "bg-white/20 text-white",
    badge: null,
    cta: false,
  },
}

interface CollectionCardProps {
  collection: Collection
  variant?: CollectionCardVariant
  /** 列表序号，用于逐个入场的延迟 */
  index?: number
  className?: string
}

export default function CollectionCard({
  collection,
  variant = "default",
  index = 0,
  className,
}: CollectionCardProps) {
  const config = VARIANTS[variant]
  const { playShutterSound } = useShutterSound()

  return (
    <motion.div
      {...revealAt(index)}
      {...cardLift}
      className={cn("h-full", config.wrapper, className)}
    >
      <Link
        href={`/collections/${collection.slug}`}
        className="group block h-full"
        onClick={playShutterSound}
      >
        <div className={cn("relative h-full overflow-hidden bg-black", config.frame)}>
          {/* 封面与渐变遮罩 */}
          <div className={cn("photo-scan relative w-full overflow-hidden", config.media)}>
            <Image
              src={collection.coverImage || "/placeholder.svg?height=800&width=1200"}
              alt={collection.title}
              fill
              // fill 必须配 sizes，否则 Next 会按 100vw 拉最大的图（控制台也会警告）。
              // 三种 variant 的占位宽度不同，取覆盖最常见形态的一档。
              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className={cn("object-cover transition-transform duration-700", config.image)}
            />
            <div
              className={cn(
                "absolute inset-0 transition-opacity duration-300",
                config.overlay,
              )}
            />

            {config.badge && (
              <div className="absolute top-5 left-5 flex items-center gap-2 bg-neon-2 px-3 py-1 text-[11px] font-medium tracking-[0.18em] text-primary-foreground">
                <span className="h-1.5 w-1.5 bg-primary-foreground/70" />
                {config.badge}
              </div>
            )}
          </div>

          {/* 文字区压在封面底部 */}
          <div className={cn("absolute bottom-0 left-0 right-0", config.body)}>
            <CollectionEyebrow
              category={collection.category}
              year={collection.year}
              tone={config.eyebrow}
              className="mb-2"
            />
            <h3
              className={cn(
                "text-white mb-2 group-hover:text-white/90 transition-colors",
                config.title,
              )}
            >
              {collection.title}
            </h3>
            <p
              className={cn(
                "text-white/80 mb-4 group-hover:text-white/90 transition-colors",
                config.desc,
              )}
            >
              {collection.description}
            </p>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {getVisibleTags(collection).map((tag) => (
                  <span
                    key={tag}
                    className={cn("px-2 py-1 text-xs backdrop-blur-sm", config.tag)}
                  >
                    {tagLabel(tag)}
                  </span>
                ))}
              </div>

              {config.cta ? (
                <span className="inline-flex shrink-0 items-center gap-2 border-b border-white/30 pb-1 text-white transition-colors group-hover:border-white">
                  进入世界
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-2"
                  />
                </span>
              ) : (
                <ArrowRight
                  size={18}
                  className={cn(
                    "shrink-0 transition-all duration-300",
                    variant === "highlight"
                      ? "text-neon-2 group-hover:translate-x-1"
                      : "text-white opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0",
                  )}
                />
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
