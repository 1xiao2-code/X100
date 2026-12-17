"use client"

import { getFeaturedCollections } from "@/lib/collections"
import CollectionCard from "./collection-card"

/**
 * 首页「精选世界」的卡片网格。
 *
 * 卡片本身的视觉全部交给 CollectionCard，这里只决定
 * 「哪些作品集上场」和「用哪种形态」。
 */
export default function FeaturedCollections() {
  const collections = getFeaturedCollections()

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
      {collections.map((collection, index) => (
        <CollectionCard
          key={collection.slug}
          collection={collection}
          variant={collection.highlight ? "highlight" : "default"}
          index={index}
        />
      ))}
    </div>
  )
}
