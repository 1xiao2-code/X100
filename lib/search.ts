import { getAllCollections } from "./collections"
import { categoryLabel, tagLabel } from "./labels"
import type { Collection } from "./types"

/**
 * 全站搜索的匹配与打分。
 *
 * 抽成纯函数、不碰 DOM 也不碰 React，好处是弹层、/showcase 的 ?q= 过滤、
 * 以及以后可能的服务端搜索可以共用同一套规则 —— 否则同一句关键词在
 * 两个地方给出两种结果，用户会觉得站坏了。
 */

/** 命中字段。权重按「用户最可能指的是什么」排：标题 > 标签 > 分类 > 描述。 */
export type SearchField = "title" | "tag" | "category" | "description"

const WEIGHTS: Record<SearchField, number> = {
  title: 6,
  tag: 4,
  category: 3,
  description: 1,
}

export interface FieldMatch {
  field: SearchField
  /** 数据里的英文键（标签/分类），用于跳转到带筛选的 URL */
  key: string
  /** 界面上真正显示给用户看的文本 */
  display: string
}

export interface SearchHit {
  collection: Collection
  score: number
  /** 命中的字段，按权重降序，界面取第一条做副标题 */
  matches: FieldMatch[]
}

interface Candidate extends FieldMatch {
  /** 参与匹配的全部字符串：英文键 + 中文标签，让中英文都能搜到 */
  haystack: string
}

function candidatesOf(collection: Collection): Candidate[] {
  const list: Candidate[] = [
    {
      field: "title",
      key: collection.title,
      display: collection.title,
      haystack: collection.title.toLowerCase(),
    },
    {
      field: "description",
      key: collection.description,
      display: collection.description,
      haystack: collection.description.toLowerCase(),
    },
    {
      field: "category",
      key: collection.category,
      display: categoryLabel(collection.category),
      haystack: `${collection.category} ${categoryLabel(collection.category)}`.toLowerCase(),
    },
  ]

  for (const tag of collection.tags) {
    // 分类与同名标签会重复（Landscape / 场景），只保留一条，避免结果里
    // 同一行出现两个一模一样的命中说明。
    if (tag.toLowerCase() === collection.category.toLowerCase()) continue
    list.push({
      field: "tag",
      key: tag,
      display: tagLabel(tag),
      haystack: `${tag} ${tagLabel(tag)}`.toLowerCase(),
    })
  }

  return list
}

/**
 * 搜索相册。
 *
 * 规则：按空白切成多个词，**每个词都必须至少命中一个字段**（AND）。
 * 这样「霓虹 夜景」会收窄而不是发散 —— 搜索框里打两个词的人，通常是在
 * 追加条件，不是在换一个条件。
 */
export function searchCollections(rawQuery: string, limit?: number): SearchHit[] {
  const tokens = rawQuery.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []

  const hits: SearchHit[] = []

  for (const collection of getAllCollections()) {
    const candidates = candidatesOf(collection)
    const matched = new Map<string, FieldMatch>()
    let score = 0
    let allTokensMatched = true

    for (const token of tokens) {
      let tokenMatched = false
      for (const candidate of candidates) {
        if (!candidate.haystack.includes(token)) continue
        tokenMatched = true
        // 前缀命中的额外奖励：搜「霓」时「霓虹之城」应当排在只是描述里
        // 蹭到「霓」的条目前面。
        score += WEIGHTS[candidate.field] + (candidate.display.toLowerCase().startsWith(token) ? 2 : 0)
        const id = `${candidate.field}:${candidate.display}`
        if (!matched.has(id)) {
          matched.set(id, { field: candidate.field, key: candidate.key, display: candidate.display })
        }
      }
      if (!tokenMatched) {
        allTokensMatched = false
        break
      }
    }

    if (!allTokensMatched || matched.size === 0) continue

    const matchList = Array.from(matched.values()).sort((a, b) => WEIGHTS[b.field] - WEIGHTS[a.field])
    hits.push({ collection, score, matches: matchList })
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    // 同分时新的在前；再同名按标题，保证顺序稳定（否则每次渲染都会跳）。
    if ((b.collection.year ?? 0) !== (a.collection.year ?? 0)) {
      return (b.collection.year ?? 0) - (a.collection.year ?? 0)
    }
    return a.collection.title.localeCompare(b.collection.title, "zh-CN")
  })

  return typeof limit === "number" ? hits.slice(0, limit) : hits
}

/** 空输入时给的推荐词：取数据里出现次数最多的标签，不让弹层一打开就是空白。 */
export function getSearchSuggestions(limit = 6): string[] {
  const counts = new Map<string, number>()
  for (const collection of getAllCollections()) {
    for (const tag of collection.tags) {
      if (tag.toLowerCase() === collection.category.toLowerCase()) continue
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    counts.set(collection.category, (counts.get(collection.category) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key)
}

/**
 * 把文本按关键词切成片段，供高亮渲染。
 *
 * 用中文标签去匹配中文输入；如果用户输入的是英文键（neon）而展示是中文（霓虹），
 * 这里匹配不到就是没有高亮 —— 结果仍然正确，只是不加底色，不做拼音/词形映射。
 */
export function splitHighlight(text: string, rawQuery: string): { text: string; hit: boolean }[] {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0 && text.toLowerCase().includes(t))

  if (tokens.length === 0) return [{ text, hit: false }]

  // 转义正则元字符，避免用户输入 ( [ . 之类把正则搞崩。
  const pattern = tokens
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")

  const parts: { text: string; hit: boolean }[] = []
  const regex = new RegExp(`(${pattern})`, "gi")
  let lastIndex = 0
  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0
    if (start > lastIndex) parts.push({ text: text.slice(lastIndex, start), hit: false })
    parts.push({ text: match[0], hit: true })
    lastIndex = start + match[0].length
  }
  if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex), hit: false })
  return parts.length > 0 ? parts : [{ text, hit: false }]
}

/** 结果里给副标题用的一句话，比如「标签 · 霓虹」。 */
export function describeMatch(match: FieldMatch): string {
  switch (match.field) {
    case "title":
      return match.display
    case "tag":
      return `标签 · ${match.display}`
    case "category":
      return `分类 · ${match.display}`
    case "description":
      return match.display
  }
}
