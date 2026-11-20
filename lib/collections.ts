import type { Collection, CollectionCategory, Photo } from "./types"

/**
 * NOTE ON `year`
 * ------------------------------------------------------------------
 * Only `harvest` carries a real, verifiable year (the author's own
 * photographs). Every other year here is a *placeholder* chosen to give the
 * timeline a plausible spread — the images in those collections are stock
 * photography with no recoverable capture date. Replace these before using
 * the site as a real portfolio.
 */

// Collection format mapping
const collectionFormats: Record<string, string> = {
  'bali': 'jpeg',
  'morocco': 'webp',
  'tokyo': 'jpg',
  'new-zealand': 'jpg',
  'iceland': 'jpg',
  'urban-portraits': 'jpg',
  'harvest': 'jpg',
  'little-ones': 'jpg'
} as const

// Collection folder name mapping (for case sensitivity)
const collectionFolders: Record<string, string> = {
  'bali': 'Bali',
  'morocco': 'Morocco',
  'tokyo': 'Tokyo',
  'new-zealand': 'new zealand',
  'iceland': 'Iceland',
  'urban-portraits': 'Urban Portraits',
  'harvest': 'Harvest',
  'little-ones': 'Little Ones'
} as const

// Collection image counts and formats
const collectionImages: Record<
  string,
  { count: number; formats: string[]; ratios?: { width: number; height: number }[] }
> = {
  'bali': { 
    count: 16,
    formats: ['jpeg', 'jpg']
  },
  'morocco': { 
    count: 21,
    formats: ['webp']
  },
  'tokyo': { 
    count: 20,
    formats: ['jpg']
  },
  'new-zealand': { 
    count: 18,
    formats: ['jpg']
  },
  'iceland': { 
    count: 14,
    formats: ['jpg']
  },
  'urban-portraits': { 
    count: 16,
    formats: ['jpg']
  },
  // 真实尺寸覆盖：这组是竖拍手机照(9:16)，不能套用默认的轮转比例
  'harvest': {
    count: 2,
    formats: ['jpg'],
    ratios: [
      { width: 1080, height: 1919 },
      { width: 1026, height: 1823 },
    ],
  },
  // 真实尺寸覆盖：默认轮转会把第 3 张当成 2:3 竖图，但这批全是 3:2 横图
  'little-ones': {
    count: 10,
    formats: ['jpg'],
    ratios: [
      { width: 1800, height: 1200 },
      { width: 1800, height: 1200 },
      { width: 1800, height: 1350 },
      { width: 1800, height: 1200 },
      { width: 1800, height: 1382 },
      { width: 1800, height: 1200 },
      { width: 1800, height: 1200 },
      { width: 1800, height: 1202 },
      { width: 1800, height: 1200 },
      { width: 1800, height: 1200 },
    ],
  },
} as const

// Common metadata for photos
const defaultMetadata = {
  camera: "Sony Alpha A7 IV",
  lens: "24-70mm f/2.8",
  aperture: "f/8.0",
  shutterSpeed: "1/250",
  iso: "100",
  focalLength: "35mm",
  takenAt: new Date().toISOString().split("T")[0],
} as const

// Aspect ratios for different image types
const aspectRatios = [
  { width: 1800, height: 1200 }, // 3:2
  { width: 1800, height: 1350 }, // 4:3
  { width: 1800, height: 1080 }, // 16:9
  { width: 1200, height: 1800 }, // 2:3 (portrait)
] as const

// Function to get images for a collection
function getCollectionImages(collectionSlug: string): Photo[] {
  // Get the proper folder name from our mapping instead of generating it
  const folderName = collectionFolders[collectionSlug]
  if (!folderName) return []

  const collectionInfo = collectionImages[collectionSlug]
  if (!collectionInfo) return []
  
  return Array.from({ length: collectionInfo.count }, (_, i) => {
    const index = i + 1
    const format = collectionSlug === 'bali' && index >= 10 && index <= 15 ? 'jpg' : collectionFormats[collectionSlug]
    const imagePath = `/${folderName}/${collectionSlug}-${index}.${format}`
    // 若该相册声明了真实尺寸，优先使用；否则按 3:2 / 4:3 / 16:9 / 2:3 轮转
    const dimensions: { width: number; height: number } =
      (collectionInfo as { ratios?: { width: number; height: number }[] }).ratios?.[i] ??
      aspectRatios[index % aspectRatios.length]

    return {
      id: `${collectionSlug}-${index}`,
      src: imagePath,
      width: dimensions.width,
      height: dimensions.height,
      alt: `${collectionSlug} image ${index}`,
      metadata: defaultMetadata,
    }
  })
}

// Function to get cover image path
function getCoverImagePath(folderName: string): string {
  const collectionSlug = folderName.toLowerCase().replace(' ', '-')
  const format = collectionFormats[collectionSlug] || 'jpg'
  return `/${folderName}/cover.${format}`
}

// Collections data
const collections: Collection[] = [
  {
    id: "1",
    slug: "new-zealand",
    title: "新西兰：长白云之乡",
    description: "从南阿尔卑斯到科罗曼德，一路的风景",
    fullDescription:
      "新西兰拥有世界上最丰富也最剧烈的地貌。从南阿尔卑斯山的雪线，到科罗曼德半岛未经修饰的海岸，这组照片拍的是 Aotearoa（长白云之乡）本身的体量，和它那种不声张的安静。",
    coverImage: getCoverImagePath("new zealand"),
    tags: ["Nature", "Landscape", "Mountains"],
    category: "Landscape",
    year: 2019,
    featured: true,
    photos: getCollectionImages("new-zealand"),
  },
  {
    id: "2",
    slug: "tokyo",
    title: "日本：霓虹与古寺",
    description: "现代与传统，常常就在同一条街上",
    fullDescription:
      "日本把两种时间并置在一起：超现代的城市，和极安静的旧日场所。这组照片看的是它们之间的那道缝——东京霓虹照亮的街巷，京都光线很暗的寺院，以及这个国家在一条街上完成的转换。",
    coverImage: getCoverImagePath("Tokyo"),
    tags: ["Urban", "Culture", "Architecture"],
    category: "Urban",
    year: 2023,
    featured: true,
    photos: getCollectionImages("tokyo"),
  },
  {
    id: "3",
    slug: "bali",
    title: "巴厘岛：众神之岛",
    description: "梯田、庙宇，和岛上缓慢的日常",
    fullDescription:
      "巴厘岛被称作众神之岛。这组照片记录了岛上的梯田、古老的庙宇、海岸线，以及巴厘人日常里那种不着急的温度——它比风景本身更接近这座岛的样子。",
    coverImage: getCoverImagePath("Bali"),
    tags: ["Tropical", "Culture", "Nature"],
    category: "Landscape",
    year: 2017,
    featured: true,
    photos: getCollectionImages("bali"),
  },
  {
    id: "4",
    slug: "iceland",
    title: "冰岛：冰与火之地",
    description: "冰川、熔岩原，和头顶的极光",
    fullDescription:
      "冰岛的地貌不太像地球上的东西。这组照片拍的是它最直接的对比：地热区冒着白汽，旁边就是巨大的冰川；瀑布切开黑色的熔岩原；而在这所有之上，极光在慢慢移动。",
    coverImage: getCoverImagePath("Iceland"),
    tags: ["Nature", "Landscape", "Winter"],
    category: "Landscape",
    year: 2021,
    featured: false,
    photos: getCollectionImages("iceland"),
  },
  {
    id: "5",
    slug: "morocco",
    title: "摩洛哥的颜色",
    description: "老城、土堡，和撒哈拉的沙丘",
    fullDescription:
      "摩洛哥是给感官准备的：颜色、纹样、光，全都不收敛。这组照片走的是老城的巷子、土黄色的古堡、撒哈拉的沙丘，以及把这些连起来的那层文化底色。",
    coverImage: getCoverImagePath("Morocco"),
    tags: ["Culture", "Desert", "Architecture"],
    category: "Urban",
    year: 2024,
    featured: false,
    photos: getCollectionImages("morocco"),
  },
  {
    id: "6",
    slug: "urban-portraits",
    title: "城市肖像",
    description: "街头的人，和城市给他们的表情",
    fullDescription:
      "这组照片只关心城市里的人。用街拍和环境肖像的方式，记录不同城市、不同文化里，普通人在自己的街上是什么样子。",
    coverImage: getCoverImagePath("Urban Portraits"),
    tags: ["Urban", "People", "Street"],
    category: "Street",
    year: 2022,
    featured: false,
    photos: getCollectionImages("urban-portraits"),
  },
  {
    id: "7",
    slug: "harvest",
    title: "秋收",
    description: "晒在院子里的玉米，和一个下午",
    fullDescription:
      "乡下院子里的一下午。刚收下来的玉米摊在太阳底下晒，活是慢的、重复的——摊开、翻面、收拢。整个院子在低斜的秋阳里变成一片金色。",
    coverImage: getCoverImagePath("Harvest"),
    tags: ["Rural", "Documentary", "Everyday"],
    category: "Documentary",
    // 真实年份：这组是本人拍摄，2026 年秋收。
    year: 2026,
    featured: true,
    highlight: true,
    photos: getCollectionImages("harvest"),
  },
  {
    id: "8",
    slug: "little-ones",
    title: "小不点",
    description: "最小的那些人，在他们自己的天气里",
    fullDescription:
      "一组蹲下来拍的婴儿和幼儿。他们的表情只存在不到一秒，来不及摆，也来不及藏。全部用柔和的自然光，多数在户外——在那个世界里一切都还很大，什么都值得再看一眼。",
    coverImage: getCoverImagePath("Little Ones"),
    tags: ["Portrait", "Family", "Everyday"],
    category: "Portrait",
    year: 2025,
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
