import posthog from "posthog-js";

/**
 * PostHog 客户端初始化。
 *
 * Next.js 15 会在应用 hydration 之前加载这个文件，所以事件从第一帧就开始采集，
 * 比放在 layout 里的 useEffect 更早，也更不容易漏掉首屏 pageview。
 *
 * 为什么不需要手写 PostHogPageView：
 * `defaults: "2026-08-30"` 这个预设把 capture_pageview 设成了 "history_change"，
 * posthog-js 会自己 patch History API，App Router 的客户端路由切换会自动出现在
 * 浏览器历史里，因此 $pageview 会被自动补发。手写组件反而会重复计数。
 */
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "/px100";

if (token) {
  posthog.init(token, {
    api_host: apiHost,
    // 走本站反代时 api_host 是相对路径，SDK 推不出控制台地址，
    // 必须显式给 ui_host，否则工具栏、录制回放链接会指向错误域名。
    ui_host: "https://eu.posthog.com",
    defaults: "2026-08-30",
    // 作品集没有登录态，匿名事件就够用；只有调用 identify() 后才建 person profile，
    // 能省下不少 billable event 额度。
    person_profiles: "identified_only",
  });

  if (process.env.NODE_ENV === "development") {
    // 本地开发时把 SDK 日志打出来，方便确认事件有没有发出去
    posthog.debug();
  }
} else if (process.env.NODE_ENV !== "production") {
  console.warn(
    "[posthog] 缺少 NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN，已跳过初始化（参考 .env.local）"
  );
}
