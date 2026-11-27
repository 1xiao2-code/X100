import type { Collection, CollectionCategory, Photo } from "./types"

/**
 * 游戏像素主题作品集。
 *
 * 原来的站点是「旅行摄影」主题，现在整体改成「游戏像素世界」：
 * 每个相册对应一个像素游戏场景（赛博城市、像素旷野、热带海岛……）。
 * 图片统一放在 /pixel-art/<slug>.png，由 AI 生成，暗色霓虹赛博像素风。
 */

// 每个相册的补充场景图张数（封面图 + 下面这些补充图）
const PIXEL_EXTRA_COUNT = 3

// 所有像素图统一 3:2 横构图（1536×1024）
const PIXEL_RATIO = { width: 1536, height: 1024 }

// 像素作品集的「拍摄」元数据，改成游戏口吻
const defaultMetadata = {
  camera: "Pixel Renderer 9000",
  lens: "16-bit Palette",
  aperture: "f/∞",
  shutterSpeed: "1 frame",
  iso: "8-bit",
  focalLength: "16×16",
  takenAt: new Date().toISOString().split("T")[0],
} as const

// 每个相册的补充场景说明（用于 alt 文案，索引对应 -2/-3/-4 图）
const PIXEL_SCENE_NAMES: Record<string, string[]> = {
  "new-zealand": ["山间溪流", "林中小径", "悬崖日出"],
  tokyo: ["雨巷", "天桥夜景", "街角便利店"],
  bali: ["海底珊瑚", "遗迹内部", "海滩日落"],
  iceland: ["冰洞", "暴风雪", "极光冰湖"],
  morocco: ["集市", "古城门", "沙漠驼队"],
  "urban-portraits": ["斗篷客", "机器人", "赛博忍者"],
  harvest: ["麦田", "风车", "谷仓"],
  "little-ones": ["巨型蘑菇", "巨型花朵", "洞穴探险"],
}

// 统一的图片生成逻辑：封面图 + 每册 3 张不同场景补充图
function getCollectionImages(collectionSlug: string): Photo[] {
  const scenes = PIXEL_SCENE_NAMES[collectionSlug] ?? []
  const photos: Photo[] = [
    {
      id: `${collectionSlug}-1`,
      src: `/pixel-art/${collectionSlug}.png`,
      width: PIXEL_RATIO.width,
      height: PIXEL_RATIO.height,
      alt: `${collectionSlug} 封面`,
      metadata: defaultMetadata,
    },
  ]
  for (let i = 0; i < PIXEL_EXTRA_COUNT; i++) {
    photos.push({
      id: `${collectionSlug}-${i + 2}`,
      src: `/pixel-art/${collectionSlug}/${collectionSlug}-${i + 2}.png`,
      width: PIXEL_RATIO.width,
      height: PIXEL_RATIO.height,
      alt: `${collectionSlug} ${scenes[i] ?? `场景 ${i + 1}`}`,
      metadata: defaultMetadata,
    })
  }
  return photos
}

// 封面图路径
function getCoverImagePath(slug: string): string {
  return `/pixel-art/${slug}.png`
}

// Collections data
const collections: Collection[] = [
  {
    id: "1",
    slug: "new-zealand",
    title: "像素旷野",
    description: "暮色下的山脊、松林，和一轮青月亮",
    fullDescription:
      "一片像素构成的旷野。山脊在天际线上起伏，松林在风里轻轻摇晃，萤火虫在草丛间明灭。这里没有路，只有一轮青色的月亮照着往前走的人。",
    coverImage: getCoverImagePath("new-zealand"),
    tags: ["Pixel", "Wilderness", "Night"],
    category: "Landscape",
    year: 2026,
    featured: true,
    photos: getCollectionImages("new-zealand"),
  },
  {
    id: "2",
    slug: "tokyo",
    title: "霓虹之城",
    description: "雨夜里，霓虹灯照亮整条街",
    fullDescription:
      "一座永不熄灯的像素都市。高楼外墙上爬满青与品红的霓虹招牌，雨落下来，把整条街染成会流动的光。这是赛博世界里最热闹、也最孤独的地方。",
    coverImage: getCoverImagePath("tokyo"),
    tags: ["Cyberpunk", "City", "Neon"],
    category: "Urban",
    year: 2026,
    featured: true,
    photos: getCollectionImages("tokyo"),
  },
  {
    id: "3",
    slug: "bali",
    title: "热带像素岛",
    description: "棕榈、碧海，和一座沉在珊瑚里的遗迹",
    fullDescription:
      "一座热带像素海岛。棕榈树在风里弯下腰，碧绿的海水底下能看见珊瑚，海边立着一座被海水泡旧了的石头遗迹。阳光很亮，但海风是凉的。",
    coverImage: getCoverImagePath("bali"),
    tags: ["Island", "Tropical", "Ruins"],
    category: "Landscape",
    year: 2026,
    featured: true,
    photos: getCollectionImages("bali"),
  },
  {
    id: "4",
    slug: "iceland",
    title: "极寒废土",
    description: "冰川、极光，和一座冻住的塔",
    fullDescription:
      "一片像素冰原。冰川像刀一样立着，绿色的极光在天上慢慢飘，风雪里立着一座不知是谁留下的塔。这里的安静，冷得能听见自己的呼吸。",
    coverImage: getCoverImagePath("iceland"),
    tags: ["Ice", "Aurora", "Wasteland"],
    category: "Landscape",
    year: 2026,
    featured: false,
    photos: getCollectionImages("iceland"),
  },
  {
    id: "5",
    slug: "morocco",
    title: "沙丘古城",
    description: "砂岩老城、狭窄的巷子，和满天的星",
    fullDescription:
      "一座像素沙漠古城。砂岩的墙和圆顶在夕阳下发着暖光，巷子窄得只容一个人侧身，集市里挂满彩色的布。天暗下来以后，星星比灯还亮。",
    coverImage: getCoverImagePath("morocco"),
    tags: ["Desert", "Ancient", "Bazaar"],
    category: "Urban",
    year: 2026,
    featured: false,
    photos: getCollectionImages("morocco"),
  },
  {
    id: "6",
    slug: "urban-portraits",
    title: "像素住民",
    description: "霓虹街上的那些角色",
    fullDescription:
      "一座像素城市里住着的人。有眼睛发光的斗篷客，有机器人，有赛博忍者，有守铺子的摊主。他们站在霓虹灯下，各自活在自己的像素格里。",
    coverImage: getCoverImagePath("urban-portraits"),
    tags: ["Character", "Cyberpunk", "Street"],
    category: "Street",
    year: 2026,
    featured: false,
    photos: getCollectionImages("urban-portraits"),
  },
  {
    id: "7",
    slug: "harvest",
    title: "像素田园",
    description: "金色黄昏里的农场、麦田和风车",
    fullDescription:
      "一片像素田园。木屋、麦田、风车，在低斜的夕阳里变成一片金色。鸡在院子里踱步，稻草人站在田边。这里的时间，慢得能数清每一穗麦子。",
    coverImage: getCoverImagePath("harvest"),
    tags: ["Farm", "Field", "Sunset"],
    category: "Documentary",
    year: 2026,
    featured: true,
    highlight: true,
    photos: getCollectionImages("harvest"),
  },
  {
    id: "8",
    slug: "little-ones",
    title: "小小冒险家",
    description: "一个背着包的小家伙，和它的机器人伙伴",
    fullDescription:
      "一个很小的冒险家，背着一个比它还大的包，带着一个小小的机器人伙伴，走进一个一切都过于巨大的世界。巨大的蘑菇、巨大的花，和一颗好奇的心。",
    coverImage: getCoverImagePath("little-ones"),
    tags: ["Cute", "Adventure", "Character"],
    category: "Portrait",
    year: 2026,
    featured: false,
    wheel: true,
    photos: getCollectionImages("little-ones"),
  },
]

// Export functions
export const getAllCollections = (): Collection[] => collections
export const getFeaturedCollections = (): Collection[] => collections.filter(collection => collection.featured)
export const getCollection = (slug: string): Collection | undefined => collections.find(collection => collection.slug === slug)
export const getAllTags = (): string[] => Array.from(new Set(collections.flatMap(collection => collection.tags)))

/** Top-level categories in the order they first appear in the data. */
export const getAllCategories = (): CollectionCategory[] =>
  Array.from(new Set(collections.map(collection => collection.category)))

/**
 * Tags to render next to a collection, with the category removed.
 * Iceland is both `Landscape` (category) and `Landscape` (tag) — printing the
 * same word twice on one card reads like a bug, so the category wins.
 */
export const getVisibleTags = (collection: Collection): string[] =>
  collection.tags.filter(tag => tag.toLowerCase() !== collection.category.toLowerCase())

/** Tags available inside a single category — used to narrow the second filter row. */
export const getTagsByCategory = (category: string): string[] =>
  Array.from(
    new Set(
      collections
        .filter(collection => !category || collection.category === category)
        .flatMap(collection => getVisibleTags(collection)),
    ),
  )
