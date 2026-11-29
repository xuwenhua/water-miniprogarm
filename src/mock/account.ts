/**
 * 用户中心的资产数据。
 *
 * 余额拆本金 / 赠送两笔，是因为两者规则不同：赠送金额不可提现、不可开票，
 * 退款时也优先扣赠送。合成一个数字存，账就对不平。
 */

export interface Wallet {
  balance: number
  principal: number
  gift: number
}

export interface RechargePlan {
  amount: number
  /** 赠送桶数 */
  bonus: number
  hot?: boolean
}

export interface TicketBatch {
  id: string
  /** 商品名，水票都是绑商品的 */
  name: string
  scope: string
  total: number
  remain: number
  /** YYYY-MM-DD */
  expire: string
  station: string
  /** 每桶抵扣单价，下单页按这个价核销 */
  pricePer: number
  /** 服务端批次状态：1使用中 2购买中 3商家清空 4已用完 5已退款 */
  state?: string
  stateDesc?: string
  /** 服务端口径：使用中 + 有剩余 + 未过期 */
  available?: boolean
}

export type TicketLogKind = 'use' | 'buy' | 'gift' | 'refund'

export interface TicketLog {
  id: string
  /** 所属批次，明细按批次筛选 */
  batchId: string
  kind: TicketLogKind
  /** 动作：使用 / 购买 / 赠送 / 退票 */
  action: string
  /** 动作说明：下单核销 2 桶 / 购买 10+1 套餐 */
  desc: string
  /** 商品名，用于展示「农夫山泉 18.9L 水票 · 时间」 */
  batchName: string
  time: string
  /** 变动前 / 变动后次数，明细里要做 8 → 6 的过程展示 */
  from: number
  to: number
  /** 变动量，正数入库、负数核销 */
  qty: number
  order?: string
}

export interface DepositLog {
  id: string
  date: string
  desc: string
  order: string
  /** 押桶数量变化 */
  delta: number
  /** 本次押金变动金额，0 表示不变 */
  fee: number
}

export interface Coupon {
  id: string
  /** 品牌券通用，网点券限单站 */
  type: '品牌券' | '网点券'
  title: string
  scope: string
  /** 金额券的面额；免上楼券为 null */
  amount: number | null
  label: string
  threshold: number
  expire: string
  used?: boolean
  usedAt?: string
}

export const WALLET: Wallet = {
  balance: 156,
  principal: 136,
  gift: 20,
}

export const RECHARGE_PLANS: RechargePlan[] = [
  { amount: 100, bonus: 1 },
  { amount: 200, bonus: 3, hot: true },
  { amount: 500, bonus: 8 },
]

export const TICKET_BATCHES: TicketBatch[] = [
  {
    id: 'TK1',
    name: '农夫山泉 天然水 18.9L',
    scope: '全部网点通用',
    total: 11,
    remain: 4,
    expire: '2027-05-31',
    station: '阳光花园水站',
    pricePer: 20,
  },
  {
    id: 'TK2',
    name: '怡宝 纯净水 18.9L',
    scope: '仅限阳光花园水站',
    total: 5,
    remain: 2,
    expire: '2026-12-20',
    station: '阳光花园水站',
    pricePer: 18,
  },
]

export const TICKET_LOGS: TicketLog[] = [
  {
    id: 'TL1',
    batchId: 'TK1',
    kind: 'use',
    action: '使用',
    desc: '下单核销 4 桶',
    batchName: '农夫山泉 18.9L 水票',
    time: '2026-11-19 08:30',
    from: 8,
    to: 4,
    qty: -4,
    order: 'QQ20261119083012',
  },
  {
    id: 'TL2',
    batchId: 'TK1',
    kind: 'use',
    action: '使用',
    desc: '下单核销 3 桶',
    batchName: '农夫山泉 18.9L 水票',
    time: '2026-11-08 17:15',
    from: 11,
    to: 8,
    qty: -3,
    order: 'QQ20261108171533',
  },
  {
    id: 'TL3',
    batchId: 'TK1',
    kind: 'buy',
    action: '购买',
    desc: '购买 10+1 套餐',
    batchName: '农夫山泉 18.9L 水票',
    time: '2026-11-01 10:02',
    from: 0,
    to: 11,
    qty: 11,
    order: 'QQ20261101100218',
  },
  {
    id: 'TL4',
    batchId: 'TK2',
    kind: 'use',
    action: '使用',
    desc: '下单核销 3 桶',
    batchName: '怡宝 18.9L 水票',
    time: '2026-10-18 14:12',
    from: 5,
    to: 2,
    qty: -3,
    order: 'QQ20261018133008',
  },
  {
    id: 'TL5',
    batchId: 'TK2',
    kind: 'gift',
    action: '赠送',
    desc: '充值赠送 5 张',
    batchName: '怡宝 18.9L 水票',
    time: '2026-10-02 09:22',
    from: 0,
    to: 5,
    qty: 5,
  },
]

export const DEPOSIT = {
  count: 3,
  total: 90,
  owe: 0,
  unit: 30,
}

export const DEPOSIT_LOGS: DepositLog[] = [
  { id: 'D1', date: '11-19', desc: '送满桶 2 · 收空桶 2', order: 'QQ20261119083012', delta: 0, fee: 0 },
  { id: 'D2', date: '11-08', desc: '送满桶 3 · 收空桶 2', order: 'QQ20261108171533', delta: 1, fee: 30 },
  { id: 'D3', date: '10-21', desc: '首次购桶 2', order: 'QQ20261021092201', delta: 2, fee: 60 },
]

export const COUPONS: Coupon[] = [
  {
    id: 'C1',
    type: '品牌券',
    title: '品牌通用满减券',
    scope: '全部参与网点',
    amount: 3,
    label: '¥3',
    threshold: 40,
    expire: '2026-12-31',
  },
  {
    id: 'C2',
    type: '网点券',
    title: '阳光花园水站 老客回馈',
    scope: '仅限阳光花园水站',
    amount: 5,
    label: '¥5',
    threshold: 60,
    expire: '2026-11-30',
  },
  {
    id: 'C3',
    type: '网点券',
    title: '免上楼费券',
    scope: '无电梯楼层可用 · 共 2 张',
    amount: null,
    label: '免上楼',
    threshold: 0,
    expire: '2026-12-15',
  },
  {
    id: 'C4',
    type: '品牌券',
    title: '新人首单券',
    scope: '全部参与网点',
    amount: 2,
    label: '¥2',
    threshold: 20,
    expire: '2026-10-31',
    used: true,
    usedAt: '2026-10-21',
  },
]

/** 水票可用张数：余量 > 0 且未过期 */
export const ticketRemain = () =>
  TICKET_BATCHES.filter((b) => b.remain > 0 && !expired(b.expire)).reduce((s, b) => s + b.remain, 0)

export const ticketTotal = () => TICKET_BATCHES.reduce((s, b) => s + b.total, 0)

export function expired(date: string): boolean {
  return new Date(`${date.replace(/-/g, '/')} 23:59:59`).getTime() < Date.now()
}

/** 距到期天数，用于「即将过期」提示 */
export function daysLeft(date: string): number {
  const end = new Date(`${date.replace(/-/g, '/')} 23:59:59`).getTime()
  return Math.ceil((end - Date.now()) / 86400000)
}
