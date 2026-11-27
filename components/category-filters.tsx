"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { getAllCategories, getTagsByCategory } from "@/lib/collections"
import { categoryLabel } from "@/lib/labels"
import { motion } from "framer-motion"

/**
 * Primary filter row: one flat category per collection.
 *
 * Kept deliberately different from TagFilters — smaller count, uppercase,
 * wider tracking, outline style — so the two rows read as two tiers instead of
 * one long undifferentiated list of pills.
 */
export default function CategoryFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get("category") || ""
  const categories = getAllCategories()

  const select = (category: string) => {
    const params = new URLSearchParams(searchParams.toString())
    const nextCategory = currentCategory === category ? "" : category

    if (nextCategory) params.set("category", nextCategory)
    else params.delete("category")

    // A tag picked under one category can be meaningless under another
    // (e.g. "Winter" when switching to Portrait) — drop it instead of showing
    // an empty result grid the user can't explain.
    const tag = params.get("tag")
    if (tag) {
      const allowed = getTagsByCategory(nextCategory)
      if (!allowed.some((t) => t.toLowerCase() === tag.toLowerCase())) params.delete("tag")
    }

    const qs = params.toString()
    router.push(qs ? `/showcase?${qs}` : "/showcase")
  }

  // `value` stays the English key so the URL stays readable; only the label is Chinese.
  const options = [{ label: "全部", value: "" }, ...categories.map((c) => ({ label: categoryLabel(c), value: c }))]

  return (
    <motion.div
      className="w-full max-w-full flex flex-wrap gap-1 sm:gap-2 justify-start sm:justify-center pb-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {options.map((option, index) => {
        const active = currentCategory === option.value
        return (
          <motion.button
            key={option.label}
            onClick={() => select(option.value)}
            aria-pressed={active}
            className={`shrink-0 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs tracking-[0.06em] sm:tracking-[0.12em] transition-colors border-2 ${
              active
                ? "bg-primary text-primary-foreground border-neon font-bold shadow-[0_0_12px_-2px_hsl(var(--neon)/0.7)]"
                : "border-border text-muted-foreground hover:border-neon hover:text-neon"
            }`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            {option.label}
          </motion.button>
        )
      })}
    </motion.div>
  )
}
