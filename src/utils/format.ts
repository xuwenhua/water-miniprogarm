/**
 * 后端时间字段有两种格式：
 * - 带时区的 ISO：2026-11-19T00:30:12.000+00:00（UTC，页面必须换算成本地时间，直接显示会差 8 小时）
 * - 不带时区的本地时间：2026-11-29 09:30:00（直接截断即可）
 */

/** 转成 YYYY-MM-DD HH:mm；解析不了就退回截断 */
export function toLocalTime(v?: string | null): string {
  if (!v) return ''
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v)) return v.slice(0, 16)
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return v.slice(0, 16)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 转成 YYYY-MM-DD；纯日期字符串原样返回，避免被当成 UTC 再偏移一天 */
export function toLocalDate(v?: string | null): string {
  if (!v) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  if (/^\d{4}-\d{2}-\d{2} /.test(v)) return v.slice(0, 10)
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return v.slice(0, 10)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
