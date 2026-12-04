"use client"

import { Suspense } from "react"
import Image from "next/image"
import CollectionGrid from "@/components/collection-grid"
import CategoryFilters from "@/components/category-filters"
import TagFilters from "@/components/tag-filters"
import ShowcaseFilterSummary from "@/components/showcase-filter-summary"
import Loading from "@/components/loading"
import { motion } from "framer-motion"

export default function ShowcasePage() {
  return (
    <div className="min-h-screen">
      {/* Spacer for header
      <div className="header-height"></div> */}

      {/* Hero Section */}
      <section className="photo-scan relative h-[50vh] w-full">
        <Image
          src="/pixel-art/tokyo.png"
          alt="像素世界总览"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/50" />
        <motion.div
          className="absolute inset-0 flex flex-col justify-center items-center text-center p-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-4xl md:text-5xl text-white mb-4">像素世界</h1>
          <p className="text-white/90 text-lg max-w-2xl">
            一个个像素搭起来的世界，按主题分组
          </p>
        </motion.div>
      </section>

      {/* Filters - two tiers: category (coarse) then tag (fine) */}
      <motion.section
        className="py-8 px-4 md:px-8 max-w-7xl mx-auto mt-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="flex flex-col items-center gap-4 mb-6">
          <CategoryFilters />
          <TagFilters />
        </div>

        {/* 结果数 + 可移除的条件：告诉用户「为什么只剩这些」 */}
        <Suspense fallback={null}>
          <ShowcaseFilterSummary />
        </Suspense>
      </motion.section>

      {/* Collections Grid */}
      <section className="py-8 px-4 md:px-8 max-w-7xl mx-auto pb-20">
        <Suspense fallback={<Loading />}>
          <CollectionGrid />
        </Suspense>
      </section>
    </div>
  )
}
