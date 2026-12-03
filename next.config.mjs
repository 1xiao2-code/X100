/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },

  // PostHog 反向代理（EU 集群）。
  // 客户端把事件发到本站 /px100/*，由 Next 服务端转发到 eu.i.posthog.com，
  // 浏览器全程看不到 posthog.com 域名 —— 广告拦截器按域名过滤就拦不住了。
  // 路径故意不用 /analytics、/tracking、/ingest 这类显眼名字，那些在拦截规则里。
  async rewrites() {
    return [
      // SDK 静态资源：session replay、surveys 等按需懒加载的 bundle
      {
        source: "/px100/static/:path*",
        destination: "https://eu-assets.i.posthog.com/static/:path*",
      },
      // 远程配置 /array/{token}/config.js —— 只有资源服务器会带正确的 cache-control
      {
        source: "/px100/array/:path*",
        destination: "https://eu-assets.i.posthog.com/array/:path*",
      },
      // 其余全部落到主 API：事件上报 /e、feature flags、录制数据
      {
        source: "/px100/:path*",
        destination: "https://eu.i.posthog.com/:path*",
      },
    ];
  },

  // PostHog 的接口路径带结尾斜杠（/e/、/flags/），不关掉的话每个上报请求
  // 都会先吃一次 308 跳转，多一个来回。
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
