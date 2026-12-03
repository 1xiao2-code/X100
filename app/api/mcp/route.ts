/**
 * X100 作品集的 MCP 端点（Streamable HTTP，全部只读）。
 *
 * 让 agent 能直接翻阅这个像素作品集，暴露三个工具：
 *   list_collections —— 相册清单
 *   get_collection   —— 单个相册的详情和图片
 *   search_photos    —— 按分类/标签/关键词筛图
 *
 * 三个工具都只读 lib/collections.ts 里的静态数据，不写库、不调外部服务。
 * 每次工具调用由 @posthog/mcp 记成一条 $mcp_tool_call，上报到
 * PostHog EU 项目 380496（MCP analytics）。
 */
import { createMcpHandler } from "mcp-handler"
import { PostHog, instrument, withMcpSessionHeader } from "@posthog/mcp"
// 这里必须用真正的 zod 4（npm 别名 zod4），不能用根目录的 "zod"。
// 项目装的是 zod 3.25，它附带的 v4 只有 ~standard.validate，缺 ~standard.jsonSchema，
// 而 MCP SDK v2 的 registerTool 要求 StandardSchemaWithJSON（两个都要）。
// 别名安装让应用侧的 zod 3 完全不受影响（@hookform/resolvers 还在用它）。
import { z } from "zod4"
import { getAllCollections, getCollection } from "@/lib/collections"
import type { Collection } from "@/lib/types"

// posthog-node 走 TCP 连接，必须 Node runtime，edge 上用不了。
export const runtime = "nodejs"

// 每个请求都要新建 McpServer 实例（mcp-handler 的模型就是这样），不能被静态化。
export const dynamic = "force-dynamic"

// 凭据全部来自 .env.local。
// token 复用浏览器端那一枚 —— 同一个项目，没必要存两份。
// host 必须是绝对地址：浏览器用的 /px100 是 Next 反向代理路径，Node 进程解析不了相对 URL。
const projectToken =
  process.env.POSTHOG_PROJECT_TOKEN ?? process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN

/**
 * 模块级单例。
 * mcp-handler 每次请求都会执行 setup 回调，但 PostHog 客户端不该跟着重建 ——
 * 否则每个请求一个新队列，事件更容易丢。
 */
const posthog = projectToken
  ? new PostHog(projectToken, {
      host: process.env.POSTHOG_HOST ?? "https://eu.i.posthog.com",
      // Serverless 函数响应发完就可能被冻结，攒批等于丢事件：一条一发。
      flushAt: 1,
      flushInterval: 0,
    })
  : null

/** 清单里用的精简视图，别把 fullDescription 和照片数组都塞进去。 */
function summarize(collection: Collection) {
  return {
    slug: collection.slug,
    title: collection.title,
    category: collection.category,
    year: collection.year ?? null,
    description: collection.description,
    photo_count: collection.photos.length,
    tags: collection.tags,
  }
}

const handler = createMcpHandler(
  (server) => {
    // instrument 必须在 server 开始接请求之前挂上；之后再注册的工具也会被自动接管。
    if (posthog) {
      instrument(server, posthog, {
        // $mcp_server_build 用不可变的部署标识；本地跑没有就留空。
        serverBuild: process.env.VERCEL_GIT_COMMIT_SHA,
      })
    }

    server.registerTool(
      "list_collections",
      {
        title: "列出所有相册",
        description:
          "返回这个像素作品集里所有相册的清单：slug、标题、分类、年份、照片数、标签。" +
          "需要某个相册的细节时，拿返回的 slug 调 get_collection。",
        inputSchema: z.object({}),
      },
      async () => {
        const collections = getAllCollections().map(summarize)
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ count: collections.length, collections }, null, 2),
            },
          ],
        }
      }
    )

    server.registerTool(
      "get_collection",
      {
        title: "查看单个相册",
        description:
          "按 slug 返回一个相册的完整信息：简介、长描述、标签，以及每张图的说明和拍摄元数据。",
        inputSchema: z.object({
          slug: z
            .string()
            .min(1)
            .describe("相册 slug，例如 tokyo、little-ones；可从 list_collections 获取"),
        }),
      },
      async ({ slug }) => {
        const collection = getCollection(slug)
        if (!collection) {
          const available = getAllCollections().map((c) => c.slug)
          return {
            content: [
              {
                type: "text" as const,
                text: `没有找到 slug 为 "${slug}" 的相册。可用 slug：${available.join("、")}`,
              },
            ],
            isError: true,
          }
        }
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  ...summarize(collection),
                  full_description: collection.fullDescription,
                  cover_image: collection.coverImage,
                  photos: collection.photos.map((photo) => ({
                    id: photo.id,
                    src: photo.src,
                    alt: photo.alt,
                    width: photo.width,
                    height: photo.height,
                    metadata: photo.metadata,
                  })),
                },
                null,
                2
              ),
            },
          ],
        }
      }
    )

    server.registerTool(
      "search_photos",
      {
        title: "搜索照片",
        description:
          "按分类、标签或关键词筛选照片，返回命中的图片及其所属相册。" +
          "三个筛选条件可以叠加，都不传则按 limit 返回最新的一批。",
        inputSchema: z.object({
          category: z
            .string()
            .optional()
            .describe("分类，如 Landscape、Urban、Street、Portrait、Documentary"),
          tag: z.string().optional().describe("标签，如 neon、ocean、cyberpunk"),
          query: z.string().optional().describe("自由文本，匹配相册标题、描述和图片说明"),
          limit: z.number().int().min(1).max(50).default(20).describe("最多返回多少张，默认 20"),
        }),
      },
      async ({ category, tag, query, limit }) => {
        const needle = query?.trim().toLowerCase()
        const matches: Array<{
          collection_slug: string
          photo_id: string
          alt: string
          src: string
        }> = []

        for (const collection of getAllCollections()) {
          if (category && collection.category.toLowerCase() !== category.toLowerCase()) continue
          if (tag && !collection.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) continue

          const haystack = `${collection.title} ${collection.description} ${collection.fullDescription}`.toLowerCase()
          const collectionMatches = needle ? haystack.includes(needle) : false

          for (const photo of collection.photos) {
            if (matches.length >= limit) break
            if (needle && !collectionMatches && !photo.alt.toLowerCase().includes(needle)) continue
            matches.push({
              collection_slug: collection.slug,
              photo_id: photo.id,
              alt: photo.alt,
              src: photo.src,
            })
          }
        }

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({ count: matches.length, photos: matches }, null, 2),
            },
          ],
        }
      }
    )
  },
  { serverInfo: { name: "x100-portfolio", version: "1.0.0" } }
)

/**
 * 2025 版协议只在 initialize 里带客户端身份，mcp-handler 又是流式返回，
 * instrument() 来不及往响应头塞 session token。官方 wrapper 在路由层补这一步，
 * 让同一个客户端的多次调用共享一个 $session_id。
 */
const route = withMcpSessionHeader(handler)

async function handle(request: Request) {
  try {
    return await route(request)
  } finally {
    // Serverless 环境里 SIGTERM 不一定触发，每次调用结束主动把队列推出去。
    // flushAt 已经是 1，这里相当于兜底。
    if (posthog) await posthog.flush()
  }
}

export { handle as GET, handle as POST }
