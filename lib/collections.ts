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
    title: "New Zealand Landscapes",
    description: "Breathtaking landscapes from across New Zealand",
    fullDescription:
      "New Zealand offers some of the most diverse and dramatic landscapes in the world. From the snow-capped Southern Alps to the pristine beaches of the Coromandel Peninsula, this collection captures the raw beauty and majesty of Aotearoa.",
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
    title: "Japan: Urban & Traditional",
    description: "The contrast between modern and traditional Japan",
    fullDescription:
      "Japan presents a fascinating juxtaposition of ultramodern urban environments and serene traditional settings. This collection explores the visual dialogue between Tokyo's neon-lit streets and the tranquil temples of Kyoto, capturing Japan's unique cultural identity.",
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
    title: "Bali: Island of the Gods",
    description: "Tropical paradise and cultural heritage of Bali",
    fullDescription:
      "Known as the Island of the Gods, Bali captivates with its dramatic landscapes, vibrant cultural heritage, and spiritual atmosphere. This collection documents the island's terraced rice fields, ancient temples, pristine beaches, and the warmth of Balinese people.",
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
    title: "Iceland: Land of Fire and Ice",
    description: "Dramatic landscapes of Iceland",
    fullDescription:
      "Iceland's otherworldly landscapes showcase nature's raw power and beauty. This collection captures the country's dramatic contrasts: steaming geothermal areas alongside massive glaciers, thundering waterfalls cutting through black lava fields, and the ethereal Northern Lights dancing above it all.",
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
    title: "Colors of Morocco",
    description: "Vibrant markets, architecture, and desert landscapes",
    fullDescription:
      "Morocco is a feast for the senses, with its vibrant colors, intricate patterns, and diverse landscapes. This collection explores the bustling medinas, ancient kasbahs, vast Sahara dunes, and the rich cultural tapestry that makes Morocco so visually captivating.",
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
    title: "Urban Portraits",
    description: "Street photography and urban life around the world",
    fullDescription:
      "This collection focuses on the human element within urban environments. Through candid street photography and environmental portraits, it captures the diversity, energy, and stories of city dwellers across different cultures and metropolises around the world.",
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
    title: "Harvest Season",
    description: "Sun-dried corn and an afternoon in the courtyard",
    fullDescription:
      "An afternoon in a rural courtyard, where freshly harvested corn is spread out to dry in the sun. The work is slow and repetitive — spread, turn, gather — and the whole yard becomes a field of gold under a low autumn sun.",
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
    title: "Little Ones",
    description: "Portraits of the smallest people, in their own weather",
    fullDescription:
      "A study of babies and toddlers at eye level — the unfiltered expressions that last less than a second. Shot in soft natural light, mostly outdoors, where the world is still enormous and everything is worth a second look.",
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
