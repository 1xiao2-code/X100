"use client"

import Image from "next/image"
import { PhotoGallery } from "@/components/photo-gallery"
import { PhotoWheel } from "@/components/photo-wheel"
import TagList from "@/components/tag-list"
import CollectionEyebrow from "@/components/collection-eyebrow"
import { getVisibleTags } from "@/lib/collections"
import { motion } from "framer-motion"
import type { Collection } from "@/lib/types"
import { useEffect } from "react"
import { capture } from "@/lib/analytics"
import FeaturedCollections from "@/components/featured-collections"
import AnimatedButton from "@/components/animated-button"
import { ArrowRight } from "lucide-react"

interface Props {
  collection: Collection
}

export function CollectionContent({ collection }: Props) {
  // 每个相册被打开一次就记一条 —— 用来回答"哪个世界里的人留得最久"，
  // 比单纯看 $pageview 多带了分类和照片数量，后面做漏斗、分群都能直接用。
  useEffect(() => {
    capture("collection_viewed", {
      collection_slug: collection.slug,
      collection_title: collection.title,
      collection_category: collection.category,
      collection_year: collection.year ?? null,
      photo_count: collection.photos.length,
      has_wheel: Boolean(collection.wheel),
    })
  }, [collection])

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="photo-scan relative h-[50vh] w-full">
        <Image
          src={collection.coverImage || "/Morocco/morocco-8.webp?height=800&width=1920"}
          alt={collection.title}
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/40" />
        <motion.div
          className="absolute inset-0 flex flex-col justify-center items-center text-center p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <CollectionEyebrow
            category={collection.category}
            year={collection.year}
            className="justify-center mb-3"
          />
          <h1 className="text-4xl md:text-5xl text-white mb-4">{collection.title}</h1>
          <p className="text-white/90 text-lg max-w-2xl mb-6">{collection.description}</p>
          <TagList tags={getVisibleTags(collection)} variant="light" />
        </motion.div>
      </section>

      {/* Collection Info */}
      <motion.section
        className="py-12 px-4 md:px-8 max-w-5xl mx-auto mb-10 mt-10"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="prose max-w-none dark:prose-invert">
          <p className="text-lg text-foreground leading-relaxed">
            {collection.fullDescription || collection.description}
          </p>
        </div>
      </motion.section>

      {/* Interactive photo wheel — opt-in per collection via `wheel: true` */}
      {collection.wheel && <PhotoWheel photos={collection.photos} />}

      {/* Photo Gallery */}
      <section className="py-8 px-4 md:px-8 max-w-[90%] mx-auto mb-20">
        <PhotoGallery photos={collection.photos} />
      </section>

      {/* Featured Collections */}
      <section className="mt-20 mb-20 py-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl mb-4">精选世界</h2>
            <p className="text-foreground max-w-2xl mx-auto">挑了几个最常被翻开的像素世界。</p>
          </motion.div>
          <FeaturedCollections />
          <motion.div
            className="text-center mt-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
          >
            <AnimatedButton href="/showcase" variant="primary" icon={<ArrowRight size={18} />}>
              查看全部世界
            </AnimatedButton>
          </motion.div>
        </div>
      </section>
    </div>
  )
} 