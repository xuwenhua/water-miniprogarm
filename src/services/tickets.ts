import {
  getMyTickets,
  getTicketFlows,
  type MyTickets,
  type TicketCard,
  type TicketDetail,
  type TicketFlow,
} from './api'
import { toLocalDate, toLocalTime } from '../utils/format'
import type { TicketBatch, TicketLog, TicketLogKind } from '../mock/account'

/** 明细类型 → 页面图标分类 */
const FLOW_KIND: Record<string, TicketLogKind> = { '1': 'buy', '2': 'use', '3': 'refund' }

/** 服务端批次 → 页面批次。价格分摊口径：套餐价 / 总次数，下单核销时按桶抵扣 */
export function mapTicketCard(c: TicketCard): TicketBatch {
  const total = Number(c.totalTimes) || 0
  const pricePer = c.price && total ? Math.round((c.price / total) * 100) / 100 : 0
  return {
    id: c.id,
    name: c.countingName,
    scope:
      c.countingDesc ||
      [c.pointName, total ? `共 ${total} 次` : ''].filter(Boolean).join(' · '),
    total,
    remain: Number(c.remainingTimes) || 0,
    // 服务端给的是 UTC 的 ISO 时间，换算成本地日期再比较和展示
    expire: toLocalDate(c.effectiveTimeEnd),
    station: c.pointName || '',
    pricePer,
    state: c.state,
    stateDesc: c.stateDesc,
    available: c.available,
  }
}

export function mapTicketFlow(f: TicketFlow, index: number, batchId: string): TicketLog {
  const kind = FLOW_KIND[f.type] || 'use'
  return {
    id: `${batchId || 'all'}-${index}-${f.time}`,
    batchId,
    kind,
    action: f.typeDesc || (kind === 'buy' ? '购买' : kind === 'refund' ? '退票' : '使用'),
    desc: f.title,
    batchName: f.countingName || '',
    time: toLocalTime(f.time),
    from: f.beforeTimes,
    to: f.afterTimes,
    qty: f.delta,
    order: f.orderNo || undefined,
  }
}

export interface TicketBundle {
  batches: TicketBatch[]
  availableTimes: number
  batchCount: number
  /** 可用批次里最近的到期日 YYYY-MM-DD */
  nearestExpire: string
  title: string
}

/** 最近一次拉到的批次，明细反查批次ID时用 */
let cache: TicketBatch[] = []

/**
 * 我的水票（汇总 + 批次）。
 * 接口不可用返回 null，页面自己展示错误态——不再用 mock 顶替，否则接口挂了也看不出来。
 */
export async function loadTickets(): Promise<TicketBundle | null> {
  const data: MyTickets | null = await getMyTickets()
  if (!data || !Array.isArray(data.tickets)) {
    cache = []
    return null
  }
  const batches = data.tickets.map(mapTicketCard)
  cache = batches
  return {
    batches,
    availableTimes: Number(data.availableTimes) || 0,
    batchCount: Number(data.batchCount) || batches.length,
    nearestExpire: toLocalDate(data.nearestExpireTime),
    title: data.title || batches[0]?.name || '',
  }
}

export interface TicketLogBundle {
  logs: TicketLog[]
  purchaseTimes: number
  usedTimes: number
  refundTimes: number
  remainingTimes: number
  /** 弹层副标题：批次名 · 可用 N 次 */
  sub: string
}

/** 水票明细。传 countingId 查单批次，不传查全部合并。接口不可用返回 null */
export async function loadTicketLogs(countingId?: string): Promise<TicketLogBundle | null> {
  const data: TicketDetail | null = await getTicketFlows(countingId)
  if (!data || !Array.isArray(data.flows)) return null

  // 全量明细接口不返回每条的批次ID，用名字反查，反查不到就挂空
  const nameToId: Record<string, string> = {}
  cache.forEach((b) => {
    nameToId[b.name] = b.id
  })
  const logs = data.flows.map((f, i) =>
    mapTicketFlow(f, i, countingId || nameToId[f.countingName || ''] || ''),
  )
  return {
    logs,
    purchaseTimes: Number(data.purchaseTimes) || 0,
    usedTimes: Number(data.usedTimes) || 0,
    refundTimes: Number(data.refundTimes) || 0,
    remainingTimes: Number(data.remainingTimes) || 0,
    sub: countingId ? data.countingName || '' : '全部水票',
  }
}
