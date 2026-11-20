"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { getTagsByCategory } from "@/lib/collections"
import { tagLabel } from "@/lib/labels"
import { motion } from "framer-motion"

export default function TagFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTag = searchParams.get("tag") || ""
  const currentCategory = searchParams.get("category") || ""
  // Narrow to the tags that actually occur inside the selected category, but
  // always keep the currently selected tag visible so it can be un-selected.
  const scoped = getTagsByCategory(currentCategory)
  const tags = currentTag && !scoped.some((t) => t.toLowerCase() === currentTag.toLowerCase())
    ? [currentTag, ...scoped]
    : scoped

  const handleTagClick = (tag: string) => {
    const params = new URLSearchParams(searchParams.toString())

    if (currentTag === tag) {
      params.delete("tag")
    } else {
      params.set("tag", tag)
    }

    router.push(`/showcase?${params.toString()}`)
  }

  return (
    <motion.div
      className="w-full max-w-full flex gap-2 justify-start overflow-x-auto pb-1 md:flex-wrap md:justify-center md:overflow-visible"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {tags.map((tag, index) => (
        <motion.button
          key={tag}
          onClick={() => handleTagClick(tag)}
          className={`shrink-0 px-3 py-1 rounded-full transition-colors text-md border ${
            currentTag === tag
              ? "bg-primary text-primary-foreground font-semibold hover:font-bold border-neon shadow-[0_0_10px_-2px_hsl(var(--neon)/0.7)]"
              : "bg-secondary text-foreground hover:bg-secondary/70 border-border hover:border-neon-2"
          }`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {tagLabel(tag)}
        </motion.button>
      ))}
    </motion.div>
  )
}
