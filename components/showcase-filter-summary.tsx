"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { X } from "lucide-react"
import { motion } from "framer-motion"
import { useCollectionFilter } from "@/hooks/use-collection-filter"

/**
 * 筛选结果摘要：告诉用户「现在被筛掉了一些东西、还剩几个、怎么退回去」。
 *
 * 这一步看起来多余，但两级筛选 + 关键词叠起来以后，空列表的常见成因是
 * 用户忘了自己还挂着一个标签 —— 没有可点的条件条，他只能盯着「没有结果」发呆。
 */
export default function ShowcaseFilterSummary() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { count, total, activeFilters, hasFilters } = useCollectionFilter()

  const navigate = (params: URLSearchParams) => {
    const qs = params.toString()
    // scroll: false —— 否则每次点掉一个条件，页面都会跳回顶部。
    router.push(qs ? `/showcase?${qs}` : "/showcase", { scroll: false })
  }

  const removeFilter = (paramName: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(paramName)
    navigate(params)
  }

  return (
    <motion.div
      className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 pt-1 pb-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.35 }}
    >
      <span className="text-xs tracking-[0.06em] text-foreground/80">
        找到 <span className="text-neon font-bold">{count}</span>
        <span className="text-muted-foreground"> / {total}</span> 个世界
      </span>

      {activeFilters.map((filter) => (
        <button
          key={`${filter.kind}-${filter.value}`}
          type="button"
          onClick={() => removeFilter(filter.kind)}
          className="search-chip group flex items-center gap-1.5 px-2 py-1 text-[10px] sm:text-[11px] text-foreground transition-colors hover:text-neon"
          aria-label={`移除筛选：${filter.label}`}
        >
          {filter.label}
          <X className="h-3 w-3 opacity-70 group-hover:opacity-100" aria-hidden="true" />
        </button>
      ))}

      {hasFilters && (
        <button
          type="button"
          onClick={() => router.push("/showcase", { scroll: false })}
          className="text-[11px] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          清除全部
        </button>
      )}
    </motion.div>
  )
}
