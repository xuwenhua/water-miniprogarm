import type { ItemIcon, Tone } from './orders'

export interface GoodsTicket {
  /** 该套餐包含的次数 */
  count: number
  days: number
  spec: string
}

export interface Goods {
  id: string
  /** 服务端商品ID（mapPointGoods 填入）；下单草稿要带上，订单接口只回 goodsId 不回 specId */
  goodsId?: string
  name: string
  /** 角标：销量第一 / 会员价 / 网点自营 */
  tag: string
  /** 门店标价 */
  price: number
  /** 会员价；接口暂无会员价建模，缺省时整行不展示 */
  member?: number
  stock: number
  cat: string
  icon: ItemIcon
  tone: Tone
  /** 桶装水要押桶 */
  deposit?: boolean
  /** 计价单位：桶 / 箱 / 台，接口会给，缺省按分类推断 */
  unit?: string
  /** 水票/套餐类，买了进水票账户 */
  ticket?: GoodsTicket
}

export interface Station {
  station: string
  dist: string
  time: string
  /** 起送/配送费规则，直接展示给用户 */
  minOrder: string
  /** 该网点的价格浮动 */
  priceAdj: number
  stockAdj: number
  /** 该网点不售的商品 id */
  off: string[]
}

export const CATS = ['全部', '饮用水', '水票', '包月套餐', '箱装水', '饮水机', '空桶押金']

export const GOODS: Goods[] = [
  {
    id: 'g1',
    name: '农夫山泉 天然水 18.9L',
    tag: '销量第一',
    price: 22,
    member: 20,
    stock: 86,
    cat: '饮用水',
    icon: 'drop',
    tone: 'blue',
    deposit: true,
  },
  {
    id: 'g2',
    name: '怡宝 纯净水 18.9L',
    tag: '会员价',
    price: 20,
    member: 18,
    stock: 54,
    cat: '饮用水',
    icon: 'barrel',
    tone: 'cyan',
    deposit: true,
  },
  {
    id: 'g3',
    name: '本地山泉 弱碱性 15L',
    tag: '网点自营',
    price: 15,
    member: 13,
    stock: 120,
    cat: '饮用水',
    icon: 'drop',
    tone: 'green',
    deposit: true,
  },
  {
    id: 'g4',
    name: '水票 10 送 1',
    tag: '赠 1 桶',
    price: 220,
    member: 210,
    stock: 999,
    cat: '水票',
    icon: 'ticket',
    tone: 'amber',
    ticket: { count: 11, days: 180, spec: '18.9L 桶装水' },
  },
  {
    id: 'g4b',
    name: '水票 20 送 2',
    tag: '多买多省',
    price: 410,
    member: 400,
    stock: 999,
    cat: '水票',
    icon: 'ticket',
    tone: 'amber',
    ticket: { count: 22, days: 180, spec: '18.9L 桶装水' },
  },
  {
    id: 'g4c',
    name: '水票 30 送 3',
    tag: '最划算',
    price: 590,
    member: 580,
    stock: 999,
    cat: '水票',
    icon: 'ticket',
    tone: 'amber',
    ticket: { count: 33, days: 365, spec: '18.9L 桶装水' },
  },
  {
    id: 'g7',
    name: '家庭包月 8 桶',
    tag: '每桶 ¥17',
    price: 136,
    member: 136,
    stock: 999,
    cat: '包月套餐',
    icon: 'ticket',
    tone: 'cyan',
    ticket: { count: 8, days: 30, spec: '18.9L 桶装水' },
  },
  {
    id: 'g6',
    name: '农夫山泉 550ml × 24',
    tag: '整箱',
    price: 36,
    member: 34,
    stock: 40,
    cat: '箱装水',
    icon: 'box',
    tone: 'blue',
  },
  {
    id: 'g8',
    name: '台式饮水机 冷热双温',
    tag: '配件',
    price: 299,
    member: 289,
    stock: 18,
    cat: '饮水机',
    icon: 'box',
    tone: 'amber',
  },
  {
    id: 'g5',
    name: '新桶押金',
    tag: '首单必选',
    price: 30,
    member: 30,
    stock: 999,
    cat: '空桶押金',
    icon: 'box',
    tone: 'indigo',
  },
]

/** 社区 → 网点：距离、起送规则、价格与库存浮动、不售商品 */
export const COMM_STATIONS: Record<string, Station[]> = {
  阳光花园小区: [
    {
      station: '阳光花园水站',
      dist: '320m',
      time: '约 30 分钟送达',
      minOrder: '满 2 桶免费送上门',
      priceAdj: 0,
      stockAdj: 0,
      off: [],
    },
    {
      station: '西门口社区水站',
      dist: '760m',
      time: '约 40 分钟送达',
      minOrder: '满 3 桶免配送费（2 桶加 2 元）',
      priceAdj: -1,
      stockAdj: -10,
      off: ['g8'],
    },
  ],
  翠湖天地二期: [
    {
      station: '翠湖便民水站',
      dist: '1.1km',
      time: '约 45 分钟送达',
      minOrder: '满 2 桶免费送上门',
      priceAdj: 1,
      stockAdj: 5,
      off: [],
    },
  ],
  高新科技产业园: [
    {
      station: '园区 A 座水站',
      dist: '2.3km',
      time: '工作日 2 小时内送达',
      minOrder: '满 2 桶免费送到工位',
      priceAdj: 1,
      stockAdj: -6,
      off: ['g3', 'g6'],
    },
  ],
}

export const DEFAULT_COMM = '阳光花园小区'
