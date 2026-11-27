import type { CollectionCategory } from "./types"

/**
 * 中文显示层。
 *
 * 分类和标签在数据里保持英文键（`Landscape`、`Winter`……），只在渲染时翻译成中文。
 * 这样做有个具体的好处：筛选是走 URL 的，`?category=Landscape` 比
 * `?category=%E9%A3%8E%E5%85%89` 更适合出现在地址栏，也不会因为大小写、编码方式
 * 在不同浏览器之间出现回退差异。中文只活在这一层。
 */

export const CATEGORY_LABELS: Record<CollectionCategory, string> = {
  Landscape: "场景",
  Urban: "城市",
  Street: "街头",
  Portrait: "角色",
  Documentary: "日常",
}

/**
 * 标签与分类共用同一套词汇（见 lib/types.ts 的注释），因此这里会出现
 * 「Landscape → 场景」与分类同名的条目。同名标签在 `getVisibleTags()` 里会被
 * 剔掉，不会在卡片上印两遍同一个词。
 */
const TAG_LABELS: Record<string, string> = {
  // 游戏像素主题标签
  Pixel: "像素",
  Wilderness: "旷野",
  Night: "夜景",
  Cyberpunk: "赛博朋克",
  City: "城市",
  Neon: "霓虹",
  Island: "海岛",
  Tropical: "热带",
  Ruins: "遗迹",
  Ice: "冰原",
  Aurora: "极光",
  Wasteland: "废土",
  Desert: "荒漠",
  Ancient: "古城",
  Bazaar: "集市",
  Character: "角色",
  Street: "街头",
  Farm: "农场",
  Field: "田园",
  Sunset: "黄昏",
  Cute: "萌系",
  Adventure: "冒险",
  // 保留旧标签（兼容历史数据）
  Nature: "自然",
  Landscape: "场景",
  Mountains: "山峦",
  Urban: "都市",
  Culture: "人文",
  Architecture: "建筑",
  Winter: "严冬",
  People: "人物",
  Rural: "乡野",
  Documentary: "日常",
  Everyday: "日常",
  Portrait: "角色",
  Family: "家人",
}

export function categoryLabel(key: string): string {
  return CATEGORY_LABELS[key as CollectionCategory] ?? key
}

export function tagLabel(key: string): string {
  return TAG_LABELS[key] ?? key
}
