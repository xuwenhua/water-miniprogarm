import type { GoodsCategory, PointGoods } from './api'
import type { Goods } from '../mock/goods'
import type { ItemIcon, Tone } from '../mock/orders'

/** 商品类型 → 图标与色板：桶装水用水滴、箱装/机器/配件用箱子 */
const TYPE_STYLE: Record<string, { icon: ItemIcon; tone: Tone }> = {
  '1': { icon: 'drop', tone: 'blue' },
  '2': { icon: 'box', tone: 'blue' },
  '3': { icon: 'box', tone: 'amber' },
  '4': { icon: 'box', tone: 'indigo' },
}

const DEFAULT_STYLE = { icon: 'box', tone: 'indigo' } as { icon: ItemIcon; tone: Tone }

/**
 * 服务端网点商品 → 选品页视图模型。
 *
 * 接口口径：商品是商家级、价格库存是网点级；会员价未建模（表内无字段），
 * 所以 member 留空，页面上不渲染「会员价」那一行。
 */
export function mapPointGoods(list: PointGoods[], categories: GoodsCategory[]): Goods[] {
  const catName: Record<string, string> = {}
  categories.forEach((c) => {
    catName[c.id] = c.categoryName
  })
  return list.map((g) => {
    const style = TYPE_STYLE[g.goodsType || ''] || DEFAULT_STYLE
    return {
      /** 下单传 specId + quantity，所以购物车用 specId 当 key */
      id: g.specId,
      goodsId: g.goodsId,
      name: g.goodsName,
      tag: g.brand || g.goodsTypeDesc || g.specName || '',
      price: Number(g.salePrice) || 0,
      stock: Number(g.availableStock ?? g.stock ?? 0),
      cat: catName[g.categoryId || ''] || g.goodsTypeDesc || '全部',
      icon: style.icon,
      tone: style.tone,
      deposit: g.depositRequired === '1',
      unit: g.unit || undefined,
    }
  })
}
