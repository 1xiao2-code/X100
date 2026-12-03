"use client";

import posthog from "posthog-js";

/**
 * 统一的自定义事件入口。
 *
 * 为什么不直接在组件里 `import posthog from "posthog-js"`：
 * 1. 服务端渲染阶段 posthog 没有 window，直接 capture 会抛错，这里统一挡掉；
 * 2. 事件名和属性写在一处，后面接漏斗分析时不用满仓库翻字符串。
 *
 * 用法：
 *   capture("collection_viewed", { collection_slug: collection.slug })
 */
export function capture(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.capture(event, properties);
}

/**
 * 标记当前访问者身份。作品集目前没有登录流程，等以后有订阅、下载原图之类
 * 需要跨设备识别的功能时再调用，并保证前后端用同一个 distinct_id。
 */
export function identify(distinctId: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  posthog.identify(distinctId, properties);
}
