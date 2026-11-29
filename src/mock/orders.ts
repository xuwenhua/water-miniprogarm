export type St = 'pending' | 'delivering' | 'pickup' | 'done' | 'aftersale' | 'cancelled'
export type ItemIcon = 'barrel' | 'ticket' | 'drop' | 'box'
export type Tone = 'blue' | 'amber' | 'cyan' | 'green' | 'indigo'

export interface OrderItem {
  name: string
  qty: number
  price: number
  icon: ItemIcon
  tone: Tone
}

export interface Barrel {
  /** 应收空桶 */
  should: number
  /** 已预付押金的桶数 */
  paid: number
  /** 欠桶 */
  owe: number
  /** 押金金额 */
  deposit: number
}

export interface Order {
  id: string
  st: St
  stName: string
  station: string
  comm: string
  mode: 'delivery' | 'pickup'
  modeName: string
  addr: string
  items: OrderItem[]
  pay: number
  payWay: string
  time: string
  desc: string
  /** 预计送达 / 自取提示 */
  eta?: string
  courier?: string
  courierInfo?: string
  pickupCode?: string
  ticketUsed?: number
  ticketName?: string
  barrel?: Barrel
}

export const TONES: Record<Tone, { bg: string; color: string }> = {
  blue: { bg: '#dde8ff', color: '#1668f0' },
  amber: { bg: '#fef3c7', color: '#b45309' },
  cyan: { bg: '#d7f1ee', color: '#0e9384' },
  green: { bg: '#dcf2e6', color: '#0f9d63' },
  indigo: { bg: '#e4e7fd', color: '#4338ca' },
}

export const tone = (t: Tone) => TONES[t] || TONES.blue

export const ORDERS: Order[] = [
  {
    id: 'QQ20261123100821',
    st: 'delivering',
    stName: '配送中',
    station: '阳光花园水站',
    comm: '阳光花园小区 3 栋 2 单元 601',
    mode: 'delivery',
    modeName: '送水上门',
    addr: '6 楼 · 无电梯',
    items: [{ name: '农夫山泉 天然水 18.9L', qty: 2, price: 20, icon: 'drop', tone: 'blue' }],
    pay: 39,
    payWay: '微信支付',
    time: '2026-11-23 08:30',
    desc: '李师傅已取货，正在前往阳光花园小区',
    eta: '15:20 前送达',
    courier: '李师傅',
    courierInfo: '已配送 1,286 单 · 好评率 99.2%',
    barrel: { should: 2, paid: 2, owe: 0, deposit: 60 },
  },
  {
    id: 'QQ20261123101526',
    st: 'pending',
    stName: '待接单',
    station: '高新科技产业园 A 座水站',
    comm: '高新科技产业园 A 座 1208',
    mode: 'delivery',
    modeName: '送水上门',
    addr: '12 楼 · 有电梯',
    items: [{ name: '农夫山泉 水票 10+1 张', qty: 1, price: 220, icon: 'ticket', tone: 'amber' }],
    pay: 217,
    payWay: '微信支付',
    time: '2026-11-23 10:15',
    desc: '已支付，等待网点接单',
    eta: '预计 30 分钟内接单',
  },
  {
    id: 'QQ20261122164045',
    st: 'pickup',
    stName: '待自取',
    station: '翠湖便民水站',
    comm: '翠湖天地二期 自取点',
    mode: 'pickup',
    modeName: '网点自取',
    addr: '距您 1.1km · 营业至 20:30',
    items: [{ name: '怡宝 纯净水 18.9L', qty: 3, price: 18, icon: 'drop', tone: 'cyan' }],
    pay: 54,
    payWay: '水票',
    time: '2026-11-22 16:40',
    desc: '商品已备好，凭取件码 6382 到店领取',
    pickupCode: '6382',
    barrel: { should: 3, paid: 0, owe: 0, deposit: 0 },
  },
  {
    id: 'QQ20261119083012',
    st: 'aftersale',
    stName: '待评价',
    station: '阳光花园水站',
    comm: '阳光花园小区 3 栋 2 单元 601',
    mode: 'delivery',
    modeName: '送水上门',
    addr: '送满桶 2 · 收空桶 2',
    items: [{ name: '本地山泉 弱碱性 15L', qty: 2, price: 13, icon: 'drop', tone: 'green' }],
    pay: 26,
    payWay: '水票',
    time: '2026-11-19 08:30',
    desc: '11-19 09:06 已送达签收 · 核对无误',
    ticketUsed: 2,
    ticketName: '农夫山泉 18.9L 水票',
    barrel: { should: 2, paid: 2, owe: 0, deposit: 60 },
  },
  {
    id: 'QQ20261108171533',
    st: 'done',
    stName: '已完成',
    station: '实验中学水站',
    comm: '市第二实验中学 教师办公室',
    mode: 'delivery',
    modeName: '送水上门',
    addr: '3 楼 · 有电梯',
    items: [{ name: '农夫山泉 550ml × 24 瓶', qty: 2, price: 34, icon: 'box', tone: 'indigo' }],
    pay: 68,
    payWay: '余额支付',
    time: '2026-11-08 17:15',
    desc: '11-08 18:02 已送达签收',
  },
]

export function findOrder(id: string): Order | undefined {
  return ORDERS.find((o) => o.id === id)
}

export const summaryOf = (o: Order) =>
  o.items.length === 1 ? o.items[0].name : `${o.items[0].name} 等 ${o.items.length} 种商品`

export const totalQty = (o: Order) => o.items.reduce((s, it) => s + it.qty, 0)
