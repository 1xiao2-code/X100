"use client"

import { useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { getAllCollections } from "@/lib/collections"
import { categoryLabel, tagLabel } from "@/lib/labels"
import { searchCollections } from "@/lib/search"
import type { Collection } from "@/lib/types"

/**
 * /showcase 的筛选状态。
 *
 * 三层叠加：关键词 → 分类 → 标签。关键词走 lib/search.ts 的同一套打分逻辑，
 * 而不是页面里另写一遍 includes —— 否则同一个词在弹层和列表页会给出不同结果，
 * 用户会以为站坏了。有关键词时结果按相关度排序，无关键词时保持数据里的原始顺序。
 */
export interface ActiveFilter {
  kind: "q" | "category" | "tag"
  /** URL 参数值的原文（英文键），用于生成删除后的地址 */
  value: string
  /** 显示给用户看的中文 */
  label: string
}

export interface CollectionFilterState {
  keyword: string
  category: string
  tag: string
  /** 命中数量 */
  count: number
  /** 全站总数 */
  total: number
  collections: Collection[]
  /** 当前生效的筛选条件，按 关键词 → 分类 → 标签 排列 */
  activeFilters: ActiveFilter[]
  hasFilters: boolean
}

export function useCollectionFilter(): CollectionFilterState {
  const searchParams = useSearchParams()
  const keyword = searchParams.get("q") ?? ""
  const category = searchParams.get("category") ?? ""
  const tag = searchParams.get("tag") ?? ""

  const state = useMemo(() => {
    const all = getAllCollections()

    let result: Collection[] = keyword.trim()
      ? searchCollections(keyword).map((hit) => hit.collection)
      : all

    if (category) {
      result = result.filter((collection) => collection.category.toLowerCase() === category.toLowerCase())
    }

    if (tag) {
      result = result.filter((collection) =>
        collection.tags.some((item) => item.toLowerCase() === tag.toLowerCase()),
      )
    }

    const activeFilters: ActiveFilter[] = []
    if (keyword.trim()) activeFilters.push({ kind: "q", value: keyword, label: `关键词「${keyword.trim()}」` })
    if (category) activeFilters.push({ kind: "category", value: category, label: categoryLabel(category) })
    if (tag) activeFilters.push({ kind: "tag", value: tag, label: tagLabel(tag) })

    return {
      keyword,
      category,
      tag,
      count: result.length,
      total: all.length,
      collections: result,
      activeFilters,
      hasFilters: activeFilters.length > 0,
    }
  }, [keyword, category, tag])

  return state
}
