import {
  getMyTickets,
  getTicketFlows,
  type MyTickets,
  type TicketCard,
  type TicketDetail,
  type TicketFlow,
} from './api'
import {
  TICKET_BATCHES,
  TICKET_LOGS,
  expired,
  ticketRemain,
  type TicketBatch,
  type TicketLog,
  type TicketLogKind,
} from '../mock/account'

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
    expire: (c.effectiveTimeEnd || '').slice(0, 10),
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
    time: f.time,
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
  /** true = 服务端数据，false = 本地兜底 */
  live: boolean
}

/** 本地兜底：没有接口数据时沿用设计稿里的示例批次 */
export function initialBundle(): TicketBundle {
  const nearest = TICKET_BATCHES.filter((b) => b.remain > 0 && !expired(b.expire))
    .map((b) => b.expire)
    .sort()[0]
  return {
    batches: TICKET_BATCHES,
    availableTimes: ticketRemain(),
    batchCount: TICKET_BATCHES.length,
    nearestExpire: nearest || '',
    title: TICKET_BATCHES[0]?.name || '',
    live: false,
  }
}

/** 带缓存的批次拉取，供下单页核销选批次复用 */
let cache: TicketBatch[] | null = null

/**
 * 我的水票（汇总 + 批次）。
 * 未登录 / 接口不可用时返回设计稿兜底数据，页面不用感知失败。
 */
export async function loadTickets(): Promise<TicketBundle> {
  const data: MyTickets | null = await getMyTickets()
  if (!data || !Array.isArray(data.tickets) || !data.tickets.length) {
    cache = null
    return initialBundle()
  }
  const batches = data.tickets.map(mapTicketCard)
  cache = batches
  return {
    batches,
    availableTimes: Number(data.availableTimes) || 0,
    batchCount: Number(data.batchCount) || batches.length,
    nearestExpire: (data.nearestExpireTime || '').slice(0, 10),
    title: data.title || batches[0]?.name || '',
    live: true,
  }
}

/** 只取批次（下单页核销用），不关心汇总 */
export async function loadTicketBatches(): Promise<TicketBatch[]> {
  if (cache) return cache
  const data = await getMyTickets()
  if (!data || !Array.isArray(data.tickets) || !data.tickets.length) {
    return TICKET_BATCHES
  }
  cache = data.tickets.map(mapTicketCard)
  return cache
}

export interface TicketLogBundle {
  logs: TicketLog[]
  purchaseTimes: number
  usedTimes: number
  refundTimes: number
  remainingTimes: number
  /** 弹层副标题：批次名 · 可用 N 次 */
  sub: string
  live: boolean
}

/**
 * 水票明细。传 countingId 查单批次，不传查全部合并。
 * 接口失败时用本地明细兜底（按 batchId 过滤）。
 */
export async function loadTicketLogs(countingId?: string): Promise<TicketLogBundle> {
  const data: TicketDetail | null = await getTicketFlows(countingId)
  if (data && Array.isArray(data.flows)) {
    // 全量明细接口不返回每条的批次ID，用名字反查，反查不到就挂空
    const nameToId: Record<string, string> = {}
    ;(cache || TICKET_BATCHES).forEach((b) => {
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
      live: true,
    }
  }

  const logs = countingId ? TICKET_LOGS.filter((l) => l.batchId === countingId) : TICKET_LOGS
  return {
    logs,
    purchaseTimes: logs.filter((l) => l.qty > 0).reduce((s, l) => s + l.qty, 0),
    usedTimes: logs.filter((l) => l.qty < 0).reduce((s, l) => s + Math.abs(l.qty), 0),
    refundTimes: logs.filter((l) => l.kind === 'refund').reduce((s, l) => s + Math.abs(l.qty), 0),
    remainingTimes: ticketRemain(),
    sub: '',
    live: false,
  }
}
