"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"
import { getFeaturedCollections, getVisibleTags } from "@/lib/collections"
import { tagLabel } from "@/lib/labels"
import { motion } from "framer-motion"
import { useShutterSound } from "./sound-effects"
import { cn } from "@/lib/utils"
import CollectionEyebrow from "./collection-eyebrow"

export default function FeaturedCollections() {
  const collections = getFeaturedCollections()
  const { playShutterSound } = useShutterSound()

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
      {collections.map((collection, index) => {
        const isHighlight = collection.highlight === true

        return (
          <motion.div
            key={collection.slug}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            viewport={{ once: true }}
            className={cn("h-full", isHighlight && "md:col-span-2 lg:col-span-3")}
          >
            <Link href={`/collections/${collection.slug}`} className="group block h-full" onClick={playShutterSound}>
              <div
                className={cn(
                  "relative h-full overflow-hidden bg-black",
                  isHighlight
                    ? "ring-2 ring-[hsl(var(--neon-2)/0.7)] shadow-[0_0_60px_-14px_rgba(255,77,255,0.55)]"
                    : "shadow-md border border-border"
                )}
              >
                {/* Image container with overlay */}
                <div
                  className={cn(
                    "photo-scan relative w-full overflow-hidden",
                    isHighlight ? "h-[280px] md:h-[420px]" : "h-80"
                  )}
                >
                  <Image
                    src={collection.coverImage || "/placeholder.svg?height=600&width=800"}
                    alt={collection.title}
                    fill
                    className={cn(
                      "object-cover transition-transform duration-700",
                      isHighlight ? "group-hover:scale-105" : "group-hover:scale-110 group-hover:opacity-80"
                    )}
                  />
                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-300",
                      isHighlight
                        ? "bg-gradient-to-r from-black/90 via-black/55 to-transparent opacity-95"
                        : "bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-70 group-hover:opacity-90"
                    )}
                  />

                  {/* Highlight badge */}
                  {isHighlight && (
                    <div className="absolute top-5 left-5 flex items-center gap-2 bg-neon-2 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-primary-foreground">
                      <span className="h-1.5 w-1.5 bg-primary-foreground/70" />
                      个人系列
                    </div>
                  )}
                </div>

                {/* Content positioned at the bottom */}
                <div
                  className={cn(
                    "absolute bottom-0 left-0 right-0 transform translate-y-0 group-hover:translate-y-0 transition-transform duration-300",
                    isHighlight ? "p-6 md:p-10 max-w-2xl" : "p-6"
                  )}
                >
                  <CollectionEyebrow
                    category={collection.category}
                    year={collection.year}
                    tone={isHighlight ? "amber" : "light"}
                    className="mb-2"
                  />
                  <h3
                    className={cn(
                      "text-white mb-2 group-hover:text-white/90 transition-colors",
                      isHighlight ? "text-2xl md:text-4xl" : "text-2xl"
                    )}
                  >
                    {collection.title}
                  </h3>
                  <p
                    className={cn(
                      "text-white/80 mb-4 text-sm group-hover:text-white/90 transition-colors",
                      isHighlight ? "line-clamp-2 md:text-base md:max-w-xl" : "line-clamp-2"
                    )}
                  >
                    {collection.description}
                  </p>
                  <div className={cn("flex items-center gap-3", isHighlight ? "" : "justify-between")}>
                    <div className="flex flex-wrap gap-2">
                      {getVisibleTags(collection).map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            "px-2 py-1 text-xs backdrop-blur-sm border",
                            isHighlight
                              ? "bg-neon-2/20 text-neon-2 border-neon-2/30"
                              : "bg-white/20 text-white border-white/20"
                          )}
                        >
                          {tagLabel(tag)}
                        </span>
                      ))}
                    </div>
                    <ArrowRight
                      size={18}
                      className={cn(
                        "shrink-0 transition-all duration-300",
                        isHighlight
                          ? "text-neon-2 group-hover:translate-x-1"
                          : "text-white opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
                      )}
                    />
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}
