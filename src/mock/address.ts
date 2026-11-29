/**
 * 收货地址。
 *
 * 楼栋与楼层拆开存，是因为这两项直接参与下单计算：
 * - 无电梯且 4 楼以上，每桶加收 1 元上楼费
 * - 网点只覆盖固定社区，inRange=false 的地址不能设为默认，也不应允许下单
 * 把它们塞进地址文本里，前端就只能靠正则猜，线上必然出错。
 */
export interface Address {
  id: string
  name: string
  /** 已脱敏，展示用 */
  phone: string
  /** 省市区 */
  region: string
  /** 小区 + 楼栋 + 单元 + 门牌 */
  detail: string
  floor: number
  hasLift: boolean
  /** 家 / 公司 / 学校 / 自定义 */
  tag: string
  isDefault: boolean
  /** 是否在当前网点配送范围内 */
  inRange: boolean
}

export const ADDRESSES: Address[] = [
  {
    id: 'AD1',
    name: '王女士',
    phone: '138****6620',
    region: '江苏省 苏州市 工业园区',
    detail: '阳光花园小区 8 栋 2 单元 502',
    floor: 5,
    hasLift: false,
    tag: '家',
    isDefault: true,
    inRange: true,
  },
  {
    id: 'AD2',
    name: '李先生',
    phone: '139****3320',
    region: '江苏省 苏州市 工业园区',
    detail: '高新科技产业园 A 座 1208 室（前台代收）',
    floor: 12,
    hasLift: true,
    tag: '公司',
    isDefault: false,
    inRange: true,
  },
  {
    id: 'AD3',
    name: '张阿姨',
    phone: '137****8899',
    region: '江苏省 苏州市 吴中区',
    detail: '翠湖天地二期 5 栋 301',
    floor: 3,
    hasLift: true,
    tag: '父母家',
    isDefault: false,
    inRange: false,
  },
]

/** 上楼费规则：4 楼以上且无电梯，每桶 1 元 */
export const LIFT_FEE_FLOOR = 4

export function liftFee(addr: Pick<Address, 'floor' | 'hasLift'>): number {
  return !addr.hasLift && addr.floor > LIFT_FEE_FLOOR ? 1 : 0
}
