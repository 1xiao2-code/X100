"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react"
import { getAllCategories, getAllCollections } from "@/lib/collections"
import { categoryLabel, tagLabel } from "@/lib/labels"
import { describeMatch, getSearchSuggestions, searchCollections, splitHighlight } from "@/lib/search"

interface SearchDialogProps {
  open: boolean
  onClose: () => void
}

/** 命中片段加底色。`mark` 自带黄色背景，必须盖掉，否则在霓虹风里像 bug。 */
function Highlight({ text, query }: { text: string; query: string }) {
  const segments = splitHighlight(text, query)
  return (
    <>
      {segments.map((segment, index) =>
        segment.hit ? (
          <mark key={index}>{segment.text}</mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  )
}

export default function SearchDialog({ open, onClose }: SearchDialogProps) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  const totalCollections = getAllCollections().length
  const totalCategories = getAllCategories().length
  const suggestions = useMemo(() => getSearchSuggestions(6), [])
  const hits = useMemo(() => searchCollections(query), [query])

  // portal 需要 document，服务端渲染阶段先不挂。
  useEffect(() => setMounted(true), [])

  // 关键词一变，选中项回到第一条 —— 否则会出现「选中项指向上一轮结果的第 3 条」
  // 这种回车打开错误页面的情况。
  useEffect(() => setActiveIndex(0), [query])

  useEffect(() => {
    if (!open) return

    restoreFocusRef.current = document.activeElement as HTMLElement | null
    // 打开即聚焦输入框，用户不用再点一下。
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 30)

    // 锁背景滚动。桌宠靠 body.style.overflow === "hidden" 判断「有模态层」，
    // 锁上以后它会自动让出方向键，不会边搜边走动。
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      restoreFocusRef.current?.focus?.()
    }
  }, [open])

  // 关闭时清空输入，下次打开是干净状态；动画期间保留内容避免闪一下。
  const close = useCallback(() => {
    onClose()
    setQuery("")
    setActiveIndex(0)
  }, [onClose])

  const goToCollection = useCallback(
    (slug: string) => {
      close()
      router.push(`/collections/${slug}`)
    },
    [close, router],
  )

  const goToShowcase = useCallback(() => {
    const q = query.trim()
    close()
    router.push(q ? `/showcase?q=${encodeURIComponent(q)}` : "/showcase")
  }, [close, query, router])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      close()
      return
    }

    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (hits.length === 0) return
      setActiveIndex((prev) => (prev + 1) % hits.length)
      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      if (hits.length === 0) return
      setActiveIndex((prev) => (prev - 1 + hits.length) % hits.length)
      return
    }

    if (event.key === "Enter") {
      event.preventDefault()
      const hit = hits[activeIndex]
      if (hit) goToCollection(hit.collection.slug)
      else goToShowcase()
      return
    }

    // 焦点锁在弹层内：Tab 在可聚焦元素之间循环，不会跑到背后页面上。
    if (event.key === "Tab") {
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
      if (!focusables || focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
  }

  // 选中项跟着滚，键盘翻到列表外时能看见。
  useEffect(() => {
    const node = itemRefs.current[activeIndex]
    node?.scrollIntoView({ block: "nearest" })
  }, [activeIndex])

  if (!mounted) return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-start justify-center px-3 sm:px-4 pt-[8vh] sm:pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onKeyDown={handleKeyDown}
        >
          {/* 背景遮罩：点一下就关，和绝大多数搜索框的肌肉记忆一致 */}
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="搜索像素世界"
            className="search-panel relative w-full max-w-2xl bg-card text-card-foreground"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            {/* ── 输入行 ── */}
            <div className="flex items-center gap-3 px-4 py-3 border-b-2 border-border">
              <Search className="h-5 w-5 shrink-0 text-neon" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜作品、标签、分类…"
                aria-label="搜索关键词"
                aria-controls="search-results"
                aria-activedescendant={hits[activeIndex] ? `search-hit-${activeIndex}` : undefined}
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent text-base sm:text-lg text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("")
                    inputRef.current?.focus()
                  }}
                  aria-label="清空关键词"
                  className="shrink-0 p-1 text-muted-foreground hover:text-neon transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex shrink-0 items-center border border-border px-1.5 py-0.5 text-[10px] tracking-widest text-muted-foreground">
                ESC
              </kbd>
            </div>

            {/* ── 结果区 ── */}
            <div ref={listRef} className="max-h-[52vh] overflow-y-auto overscroll-contain">
              {query.trim() === "" ? (
                <div className="px-4 py-4">
                  <p className="mb-3 text-[11px] tracking-[0.18em] text-muted-foreground">
                    试试这些
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setQuery(tagLabel(tag))}
                        className="search-chip px-2.5 py-1 text-xs text-foreground transition-colors hover:text-neon"
                      >
                        {tagLabel(tag)}
                      </button>
                    ))}
                  </div>
                  <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                    共 {totalCollections} 个世界 · {totalCategories} 个分类。
                    直接打字搜索，或者从上面的词开始。
                  </p>
                </div>
              ) : hits.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm text-foreground">没有找到「{query.trim()}」</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    换个说法试试，比如「霓虹」「角色」「夜景」
                  </p>
                </div>
              ) : (
                <ul id="search-results" role="listbox" aria-label="搜索结果" className="py-1">
                  {hits.map((hit, index) => {
                    // 标题已经在主行显示了，副标题只补充「为什么这条被搜到」。
                    // 分类标签和同名标签会译成同一个中文（Portrait 和 Character 都是「角色」），
                    // 撞了就跳过，否则会出现「角色 · 2026 · 标签 · 角色」这种重复。
                    const categoryText = categoryLabel(hit.collection.category)
                    const reason = hit.matches.find(
                      (match) => match.field !== "title" && match.display !== categoryText,
                    )
                    return (
                      <li key={hit.collection.slug} role="option" aria-selected={index === activeIndex}>
                        <button
                          id={`search-hit-${index}`}
                          ref={(node) => {
                            itemRefs.current[index] = node
                          }}
                          type="button"
                          onClick={() => goToCollection(hit.collection.slug)}
                          onMouseEnter={() => setActiveIndex(index)}
                          className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors ${
                            index === activeIndex
                              ? "search-result--active border-transparent"
                              : "border-transparent hover:bg-secondary"
                          }`}
                        >
                          <span className="relative block h-11 w-16 shrink-0 overflow-hidden border border-border bg-black">
                            <Image
                              src={hit.collection.coverImage}
                              alt=""
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm text-foreground">
                              <Highlight text={hit.collection.title} query={query} />
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {categoryText}
                              {hit.collection.year ? ` · ${hit.collection.year}` : ""}
                              {reason ? (
                                <>
                                  {" · "}
                                  <Highlight text={describeMatch(reason)} query={query} />
                                </>
                              ) : null}
                            </span>
                          </span>

                          <ArrowRight
                            className={`h-4 w-4 shrink-0 transition-opacity ${
                              index === activeIndex ? "opacity-100 text-neon" : "opacity-0"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {/* ── 底部：查看全部结果 / 快捷键提示 ── */}
            <div className="flex items-center justify-between gap-3 border-t-2 border-border px-4 py-2">
              <button
                type="button"
                onClick={goToShowcase}
                className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-neon"
              >
                <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {query.trim() ? "在「世界」中查看全部结果" : "浏览全部世界"}
              </button>
              <span className="hidden sm:flex items-center gap-3 text-[10px] tracking-widest text-muted-foreground">
                <span>↑↓ 选择</span>
                <span>↵ 打开</span>
                {hits.length > 0 && <span className="text-neon">{hits.length} 个结果</span>}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
