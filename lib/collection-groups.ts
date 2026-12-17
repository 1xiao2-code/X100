/**
 * 把列表按固定大小切组。
 *
 * /showcase 的排版规律是「每组 7 个：第 1 个当大卡，后 6 个排成三列两行」。
 * 这个规则属于数据编排，不属于渲染，所以从组件里挪出来，
 * 组件只负责「拿组渲染」。
 */
export function groupCollections<T>(items: T[], size = 7): T[][] {
  if (size <= 0) return items.length ? [items] : []

  const groups: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    const group = items.slice(i, i + size)
    if (group.length > 0) groups.push(group)
  }
  return groups
}
