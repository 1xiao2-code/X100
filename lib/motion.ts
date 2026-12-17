import type { MotionProps } from "framer-motion"

/**
 * 全站统一的入场动效预设。
 *
 * 之前每个页面都把 `initial / whileInView / transition / viewport` 四行
 * 原样抄一遍，参数还各自微调过（0.5 / 0.6 / 0.8），改一处永远漏两处。
 * 这里收敛成三个方向 + 一个延迟工具，页面只写 `{...revealUp}`，
 * 需要调速时再覆盖 transition。
 */

/** 自下而上淡入。首页、区块标题、卡片列表的默认入场。 */
export const revealUp: MotionProps = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
}

/** 自左向右淡入。用于双栏布局的左栏。 */
export const revealLeft: MotionProps = {
  initial: { opacity: 0, x: -20 },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true },
}

/** 自右向左淡入。用于双栏布局的右栏。 */
export const revealRight: MotionProps = {
  initial: { opacity: 0, x: 20 },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true },
}

/** 列表项逐个入场：按索引递增延迟，配合 stagger 的观感。 */
export function revealAt(index: number, step = 0.1): MotionProps {
  return {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.5, delay: index * step },
  }
}

/** 卡片悬停轻微上浮，全站卡片统一手感。 */
export const cardLift = {
  whileHover: { y: -5, transition: { duration: 0.2 } },
} as const
