"use client"

import { useCollectionFilter } from "@/hooks/use-collection-filter"
import { groupCollections } from "@/lib/collection-groups"
import CollectionCard from "./collection-card"

/**
 * /showcase 的作品集列表。
 *
 * 筛选与排序在 useCollectionFilter 里（走 URL 参数），
 * 分组在 lib/collection-groups 里，卡片在 CollectionCard 里。
 * 这里只剩「按组摆出来」这一件事。
 */

/** 每组 7 个：1 张大卡 + 6 张常规卡，正好铺满三列两行。 */
const GROUP_SIZE = 7

export default function CollectionGrid() {
  const { collections: filtered } = useCollectionFilter()

  if (filtered.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-medium mb-2">没有找到像素世界</h3>
        <p className="text-gray-600 dark:text-gray-400">换一个关键词，或取消当前的筛选</p>
      </div>
    )
  }

  return (
    <div className="space-y-16">
      {groupCollections(filtered, GROUP_SIZE).map((group, groupIndex) => (
        <div key={`group-${groupIndex}`} className="space-y-8">
          <CollectionCard collection={group[0]} variant="banner" />

          {group.length > 1 && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {group.slice(1).map((collection, index) => (
                <CollectionCard key={collection.slug} collection={collection} index={index} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
