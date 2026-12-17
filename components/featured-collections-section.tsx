"use client"

import { ArrowRight } from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { revealUp } from "@/lib/motion"
import FeaturedCollections from "./featured-collections"
import AnimatedButton from "./animated-button"

/**
 * 「精选世界」区块：标题 + 卡片网格 + 去往 /showcase 的按钮。
 *
 * 这段结构原本在首页、/contact、作品集详情页各抄了一份，
 * 三份的文案一字不差，只有外层间距和标题是否用主题色不同。
 * 那些差异留成 props，结构只保留一份。
 */
interface FeaturedCollectionsSectionProps {
  /** 外层 section 的间距类，各页面留白不同 */
  className?: string
  /** 标题是否使用主题色（首页用了 text-primary） */
  accentTitle?: boolean
  title?: string
  description?: string
  ctaLabel?: string
  ctaHref?: string
  id?: string
}

export default function FeaturedCollectionsSection({
  className,
  accentTitle = false,
  title = "精选世界",
  description = "挑了几个最常被翻开的像素世界。",
  ctaLabel = "查看全部世界",
  ctaHref = "/showcase",
  id,
}: FeaturedCollectionsSectionProps) {
  return (
    <section
      id={id}
      className={cn("mt-20 mb-20 py-20 px-4 md:px-8", className)}
    >
      <div className="max-w-7xl mx-auto">
        <motion.div className="text-center mb-12" {...revealUp} transition={{ duration: 0.6 }}>
          <h2
            className={cn(
              "text-3xl md:text-4xl mb-4",
              accentTitle && "text-primary",
            )}
          >
            {title}
          </h2>
          <p className="text-foreground max-w-2xl mx-auto">{description}</p>
        </motion.div>

        <FeaturedCollections />

        <motion.div
          className="text-center mt-12"
          {...revealUp}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <AnimatedButton href={ctaHref} variant="primary" icon={<ArrowRight size={18} />}>
            {ctaLabel}
          </AnimatedButton>
        </motion.div>
      </div>
    </section>
  )
}
