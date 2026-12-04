"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import SearchDialog from "./search-dialog"

/**
 * 全站搜索的开关状态。
 *
 * 为什么不把弹层直接挂在 Header 里：Header 用了 `-translate-y-[80px]` 做
 * 下滑隐藏，而 transform 会给 `position: fixed` 的子元素造一个新的包含块，
 * 弹层会被一起拽走、位置算错。所以状态提到这里、弹层挂到 body 上，
 * Header 只负责触发。
 */
interface SearchContextValue {
  open: boolean
  openSearch: () => void
  closeSearch: () => void
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function useSearch(): SearchContextValue {
  const ctx = useContext(SearchContext)
  if (!ctx) throw new Error("useSearch 必须在 <SearchProvider> 内部使用")
  return ctx
}

/** 正在输入的地方不抢「/」键，否则用户永远打不出斜杠。 */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable
}

export default function SearchProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  const openSearch = useCallback(() => setOpen(true), [])
  const closeSearch = useCallback(() => setOpen(false), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Ctrl/⌘ + K：桌面端最通用的「打开搜索」手势。
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((prev) => !prev)
        return
      }
      // 单独的「/」：滑手可达，不打断正在输入的人。
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target)) {
        event.preventDefault()
        setOpen(true)
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const value = useMemo<SearchContextValue>(
    () => ({ open, openSearch, closeSearch }),
    [open, openSearch, closeSearch],
  )

  return (
    <SearchContext.Provider value={value}>
      {children}
      <SearchDialog open={open} onClose={closeSearch} />
    </SearchContext.Provider>
  )
}
