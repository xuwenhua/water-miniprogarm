<template>
  <view class="goods">
    <!-- 头部：导航 + 网点 + 配送方式 -->
    <view class="hd" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="hd__bar" :style="'height:' + navBarHeight + 'px'">
        <view class="hd__back" @tap="goBack">
          <AppIcon name="back" :size="22" color="#FFFFFF" :stroke="2.2" />
        </view>
        <text class="hd__title">选购商品</text>
      </view>

      <view class="loc" hover-class="loc--tap" @tap="openSwitch">
        <view class="loc__main">
          <AppIcon name="pin" :size="16" color="#FFFFFF" :stroke="1.6" />
          <text class="loc__t">{{ headerText }}</text>
        </view>
        <text class="loc__act">切换</text>
      </view>

      <view class="segwrap">
        <view class="seg">
          <view
            class="seg__i"
            :class="{ 'seg__i--on': mode === 'delivery' }"
            @tap="mode = 'delivery'"
          >
            <text>送水上门</text>
          </view>
          <view
            class="seg__i"
            :class="{ 'seg__i--on': mode === 'pickup' }"
            @tap="mode = 'pickup'"
          >
            <text>网点自取</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 主体：左分类 / 右商品 -->
    <view class="main">
      <!-- 未登录：不发任何业务请求 -->
      <view v-if="phase === 'unauth'" class="state">
        <text class="state__t">请先登录</text>
        <text class="state__s">登录后才能查看网点商品并下单</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="init">
          <text>重新登录</text>
        </view>
      </view>

      <!-- 加载中 -->
      <view v-else-if="phase === 'loading'" class="state">
        <text class="state__t">加载中…</text>
        <text class="state__s">正在获取网点商品</text>
      </view>

      <!-- 请求失败：可重试 -->
      <view v-else-if="phase === 'error'" class="state">
        <text class="state__t">加载失败</text>
        <text class="state__s">{{ errorMsg }}</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="init">
          <text>重试</text>
        </view>
      </view>

      <!-- 接口通了但这个网点没有商品（categories / goods 都是空数组） -->
      <view v-else-if="!goods.length" class="state">
        <text class="state__t">该网点暂无商品</text>
        <text class="state__s">可以切换到其它网点看看</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="openSwitch">
          <text>切换网点</text>
        </view>
      </view>

      <template v-else>
        <view class="cats">
          <view
            v-for="c in cats"
            :key="c"
            class="cat"
            :class="{ 'cat--on': cat === c }"
            @tap="pickCat(c)"
          >
            <text>{{ c }}</text>
            <text v-if="catCount(c)" class="cat__badge">{{ catCount(c) }}</text>
          </view>
        </view>

        <view class="items">
          <view class="items__head">
            <view class="items__title">
              <view class="items__bar" />
              <text class="items__cat">{{ cat }}</text>
            </view>
            <text class="items__count">{{ visibleGoods.length }} 款</text>
          </view>

          <view class="mtip">
            <AppIcon name="bell" :size="13" color="#0F62D6" :stroke="1.8" />
            <text class="mtip__t">{{ modeTip }}</text>
          </view>

          <view v-for="g in visibleGoods" :key="g.id" class="g" :class="{ 'g--off': soldOut(g) }">
            <view class="g__ic" :style="'background:' + tone(g.tone).bg">
              <AppIcon :name="g.icon" :size="30" :color="tone(g.tone).color" :stroke="1.8" />
              <text v-if="g.deposit" class="g__badge">可押桶</text>
            </view>

            <view class="g__main">
              <text class="g__n">{{ g.name }}</text>

              <view class="g__tags">
                <text v-if="g.tag" class="g__tag">{{ g.tag }}</text>
                <text v-if="soldOut(g)" class="g__off">已售罄</text>
                <text v-else class="g__stock">库存 {{ g.stock }}</text>
              </view>

              <view class="g__b">
                <view class="g__p">
                  <!-- 后端没有会员价字段（商品表无该建模），所以不渲染会员价那一行 -->
                  <text class="g__price" :class="{ 'g__price--off': soldOut(g) }">¥{{ g.price }}</text>
                </view>

                <view v-if="!soldOut(g)" class="stepper">
                  <template v-if="qty(g.id) > 0">
                    <view class="stepper__btn stepper__btn--sub" @tap="sub(g)">
                      <AppIcon name="minus" :size="14" color="#1677FF" :stroke="2.4" />
                    </view>
                    <text class="stepper__n">{{ qty(g.id) }}</text>
                  </template>
                  <view class="stepper__btn stepper__btn--add" @tap="add(g)">
                    <AppIcon name="plus" :size="15" color="#FFFFFF" :stroke="2.2" />
                  </view>
                </view>
              </view>
            </view>
          </view>

          <view v-if="!visibleGoods.length" class="empty">
            <text>该分类暂未上架商品</text>
          </view>

          <view class="safe-pad" />
        </view>
      </template>
    </view>

    <!-- 购物车条：金额一律交给确认订单页试算，这里只显示件数 -->
    <view class="cart">
      <view class="cart__bar">
        <view class="cart__ic" @tap="toggleCart">
          <AppIcon name="cart" :size="24" color="#FFFFFF" :stroke="1.8" />
          <view v-if="count > 0" class="cart__badge"><text>{{ count }}</text></view>
        </view>
        <view class="cart__main" @tap="toggleCart">
          <template v-if="count > 0">
            <text class="cart__total">已选 {{ count }} 件</text>
            <text class="cart__sub">金额在确认订单时计算</text>
          </template>
          <text v-else class="cart__empty">购物车是空的</text>
        </view>
        <view
          class="cart__btn"
          :class="{ 'cart__btn--disabled': !count || phase !== 'ready' }"
          hover-class="cart__btn--tap"
          @tap="goConfirm"
        >
          <text>去结算</text>
        </view>
      </view>
    </view>

    <!-- 购物车明细：无遮罩，浮在购物车条之上 -->
    <view v-if="showCart" class="cs">
      <view class="cs__hd">
        <text class="cs__t">购物车</text>
        <text class="cs__clear" @tap="clearCart">清空</text>
        <view class="cs__close" hover-class="cs__close--tap" @tap="showCart = false">
          <AppIcon name="close" :size="15" color="#475569" :stroke="2.1" />
        </view>
      </view>

      <scroll-view class="cs__body" :scroll-y="true" :show-scrollbar="false">
        <view class="cs__inner">
          <view v-for="l in cartLines" :key="l.id" class="cl">
            <view class="cl__ic" :style="'background:' + tone(l.tone).bg">
              <AppIcon :name="l.icon" :size="20" :color="tone(l.tone).color" :stroke="1.7" />
            </view>
            <view class="cl__main">
              <text class="cl__n">{{ l.name }}</text>
              <text class="cl__p">{{ linePrice(l) }}</text>
            </view>
            <view class="stepper">
              <view class="stepper__btn stepper__btn--sub" @tap="subById(l.id)">
                <AppIcon name="minus" :size="13" color="#1677FF" :stroke="2.4" />
              </view>
              <text class="stepper__n">{{ l.qty }}</text>
              <view class="stepper__btn stepper__btn--add" @tap="addById(l.id)">
                <AppIcon name="plus" :size="14" color="#FFFFFF" :stroke="2.2" />
              </view>
            </view>
          </view>
          <text class="cs__end">共 {{ count }} 件 · 金额在确认订单时计算</text>
        </view>
      </scroll-view>
    </view>

    <!-- 切换网点：真实网点列表（/point/list），不再有「社区 → 网点」两级 -->
    <view v-if="showSwitch" class="sw">
      <view class="sw__hd">
        <view class="sw__handle" />
        <view class="sw__close" hover-class="sw__close--tap" @tap="showSwitch = false">
          <AppIcon name="close" :size="16" color="#475569" :stroke="2.1" />
        </view>
      </view>

      <view class="sw__body">
        <text class="sw__t">切换网点</text>
        <text class="sw__s">不同网点的商品与库存不同</text>

        <scroll-view class="sw__scroll" :scroll-y="true" :show-scrollbar="false">
          <view class="sw__inner">
            <view v-if="pointsLoading" class="sw__tip">
              <text>正在加载网点…</text>
            </view>
            <view v-else-if="pointsError" class="sw__tip">
              <text>{{ pointsError }}</text>
              <text class="sw__retry" @tap="loadPoints">重试</text>
            </view>
            <view v-else-if="!points.length" class="sw__tip">
              <text>暂无可用网点</text>
            </view>
            <view
              v-for="p in points"
              :key="p.id"
              class="sws"
              :class="{ 'sws--on': tempPointId === p.id }"
              @tap="tempPointId = p.id"
            >
              <view class="sws__main">
                <text class="sws__n">{{ p.pointName }}</text>
                <text v-if="pointMeta(p)" class="sws__s">{{ pointMeta(p) }}</text>
              </view>
              <view class="swc__radio" :class="{ 'swc__radio--on': tempPointId === p.id }" />
            </view>
          </view>
        </scroll-view>

        <view class="sw__btn" hover-class="sw__btn--tap" @tap="confirmSwitch">
          <text>确认切换</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro, { useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { tone } from '../../mock/orders'
import type { Goods } from '../../mock/goods'
import { getNearestPoint, getPointGoods, getPointList, type CommunityPoint } from '../../services/api'
import { mapPointGoods } from '../../services/goods'
import { requireSession } from '../../services/auth'

const { statusBarHeight, navBarHeight } = getNavLayout()

/* ---------------- 页面状态 ---------------- */
/** unauth 未登录 / loading 加载中 / error 请求失败（可重试） / ready 数据就绪 */
type Phase = 'unauth' | 'loading' | 'error' | 'ready'
const phase = ref<Phase>('loading')
const errorMsg = ref('')

/** 当前网点（页面只认后端网点，mock 的社区 / 网点两级结构已去掉） */
interface PointLite {
  id: string
  name: string
  /** 营业时间，网点对象没给就为空串，页面不显示 */
  hours: string
  merchantNo: string
}

const pointId = ref('')
const pointName = ref('')
const hours = ref('')
const merchantNo = ref('')

const goods = ref<Goods[]>([])
const cats = ref<string[]>(['全部'])
const cat = ref('全部')

const mode = ref<'delivery' | 'pickup'>('delivery')

const router = useRouter()
// 路由只认 pointId（首页「再来一单」会带）。
// cat=ticket / cat=package（水票页「续购水票」带过来）后端没有对应分类，直接忽略，不报错。
const routePointId = String(router.params?.pointId || '')

const hoursOf = (p?: { businessStartTime?: string; businessEndTime?: string } | null) =>
  p && p.businessStartTime && p.businessEndTime ? `${p.businessStartTime}–${p.businessEndTime}` : ''

/* ---------------- 拉数据 ---------------- */

/** 路由带 pointId 就按网点列表找它，否则用后端推荐的最近网点 */
async function resolvePoint(): Promise<PointLite | null> {
  if (routePointId) {
    const list = await getPointList()
    // 列表请求失败：交给上层展示「加载失败 + 重试」，不静默换一个网点
    if (!list) return null
    const hit = list.find((p) => p.id === routePointId)
    if (hit) {
      return { id: hit.id, name: hit.pointName, hours: hoursOf(hit), merchantNo: hit.merchantNo || '' }
    }
    // 路由带来的网点不在启用列表里（已停用 / 已删除）：退回最近网点，页面仍可用
    Taro.showToast({ title: '该网点不可用，已切换到最近网点', icon: 'none' })
  }
  // 不传经纬度：未授权定位时后端按网点排序兜底返回一条
  const p = await getNearestPoint()
  if (!p || !p.id) return null
  return { id: p.id, name: p.pointName || '', hours: hoursOf(p), merchantNo: '' }
}

/** 一次拉全量商品与分类；成功返回 true */
async function loadGoodsFor(p: PointLite): Promise<boolean> {
  const data = await getPointGoods({ pointId: p.id })
  if (!data) return false

  const categories = data.categories || []
  goods.value = mapPointGoods(data.goods || [], categories)

  // 分类完全用接口返回的，前面固定补一个「全部」；切换分类在前端过滤
  const names: string[] = []
  categories.forEach((c) => {
    if (c.categoryName && !names.includes(c.categoryName)) names.push(c.categoryName)
  })
  cats.value = ['全部', ...names]
  if (!cats.value.includes(cat.value)) cat.value = '全部'

  // 选品接口自带网点名与商户号，优先用它
  if (data.pointName) pointName.value = data.pointName
  merchantNo.value = data.merchantNo || p.merchantNo || ''
  return true
}

/**
 * 切到指定网点并重新拉商品。
 * prev 不为空 = 切换网点场景，拉失败时回滚到原网点，避免购物车和网点错配。
 */
async function applyPoint(p: PointLite, prev: PointLite | null): Promise<boolean> {
  pointId.value = p.id
  pointName.value = p.name
  hours.value = p.hours
  merchantNo.value = p.merchantNo
  phase.value = 'loading'
  errorMsg.value = ''

  const ok = await loadGoodsFor(p)
  if (ok) {
    phase.value = 'ready'
    return true
  }

  if (prev) {
    pointId.value = prev.id
    pointName.value = prev.name
    hours.value = prev.hours
    merchantNo.value = prev.merchantNo
    phase.value = 'ready'
  } else {
    errorMsg.value = '商品加载失败，请重试'
    phase.value = 'error'
  }
  return false
}

async function init() {
  phase.value = 'loading'
  errorMsg.value = ''
  // 选品接口需要登录：没登录态就停在「请先登录」，一个业务请求都不发
  const ok = await requireSession()
  if (!ok) {
    phase.value = 'unauth'
    return
  }
  const p = await resolvePoint()
  if (!p) {
    errorMsg.value = '未能获取服务网点，请重试'
    phase.value = 'error'
    return
  }
  await applyPoint(p, null)
}

onMounted(init)

/* ---------------- 展示 ---------------- */
const headerText = computed(() => {
  if (phase.value === 'unauth') return '请先登录'
  if (pointName.value) {
    return hours.value ? `${pointName.value} · 营业 ${hours.value}` : pointName.value
  }
  if (phase.value === 'loading') return '正在获取网点…'
  if (phase.value === 'error') return '网点加载失败'
  return '未选择网点'
})

/**
 * 中性说明：配送费、上楼费、押桶、优惠券、水票抵扣都由确认订单页调后端试算，
 * 原来的「满 2 桶免配送」「首单立减 5 元」「自取营业 07:30–21:00」都是写死的、无法证实，已去掉。
 */
const modeTip = computed(() =>
  mode.value === 'pickup'
    ? `到店自取${hours.value ? ` · 营业 ${hours.value}` : ''}，费用在确认订单时按网点规则计算`
    : '配送费、上楼费在确认订单时按网点规则计算',
)

const visibleGoods = computed(() =>
  cat.value === '全部' ? goods.value : goods.value.filter((g) => g.cat === cat.value),
)

function pickCat(c: string) {
  cat.value = c
}

/** 库存为 0：接口的 availableStock 已经是 stock - lockedStock */
const soldOut = (g: Goods) => g.stock <= 0

/* ---------------- 购物车（key = specId） ---------------- */
const cart = ref<Record<string, number>>({})

const qty = (id: string) => cart.value[id] || 0

const catCount = (name: string) => {
  const list = name === '全部' ? goods.value : goods.value.filter((g) => g.cat === name)
  return list.reduce((s, g) => s + qty(g.id), 0)
}

const count = computed(() => Object.values(cart.value).reduce((s, n) => s + n, 0))

const cartLines = computed(() =>
  Object.entries(cart.value)
    .map(([id, n]) => {
      const g = goods.value.find((x) => x.id === id)
      if (!g) return null
      return {
        id,
        name: g.name,
        qty: n,
        price: g.price,
        unit: g.unit || '',
        icon: g.icon,
        tone: g.tone,
      }
    })
    .filter(Boolean) as Array<{
    id: string
    name: string
    qty: number
    price: number
    unit: string
    icon: Goods['icon']
    tone: Goods['tone']
  }>,
)

const linePrice = (l: { price: number; unit: string }) =>
  l.unit ? `¥${l.price} / ${l.unit}` : `¥${l.price}`

function add(g: Goods) {
  if (soldOut(g)) {
    Taro.showToast({ title: '该商品已售罄', icon: 'none' })
    return
  }
  const cur = cart.value[g.id] || 0
  // 按可售库存拦超卖
  if (cur >= g.stock) {
    Taro.showToast({ title: `本网点仅剩 ${g.stock} 件`, icon: 'none' })
    return
  }
  cart.value = { ...cart.value, [g.id]: cur + 1 }
}

function sub(g: Goods) {
  subById(g.id)
}

function addById(id: string) {
  const g = goods.value.find((x) => x.id === id)
  if (g) add(g)
}

function subById(id: string) {
  const next = (cart.value[id] || 0) - 1
  const copy = { ...cart.value }
  if (next <= 0) delete copy[id]
  else copy[id] = next
  cart.value = copy
}

/** 换网点后：新网点没有的商品直接移除，数量超过新库存的按库存截断 */
function pruneCart() {
  const byId: Record<string, Goods> = {}
  goods.value.forEach((g) => {
    byId[g.id] = g
  })
  const next: Record<string, number> = {}
  let removed = 0
  let adjusted = 0
  Object.entries(cart.value).forEach(([id, n]) => {
    const g = byId[id]
    if (!g || g.stock <= 0) {
      removed += n
      return
    }
    const q = Math.min(n, g.stock)
    if (q !== n) adjusted += n - q
    next[id] = q
  })
  cart.value = next
  return { removed, adjusted }
}

const showCart = ref(false)

function toggleCart() {
  if (!count.value) {
    Taro.showToast({ title: '先挑几件水吧', icon: 'none' })
    return
  }
  showCart.value = !showCart.value
}

function clearCart() {
  cart.value = {}
  showCart.value = false
  Taro.showToast({ title: '已清空购物车', icon: 'none' })
}

/* ---------------- 切换网点 ---------------- */
const showSwitch = ref(false)
const points = ref<CommunityPoint[]>([])
const pointsLoading = ref(false)
const pointsError = ref('')
const tempPointId = ref('')

const pointMeta = (p: CommunityPoint) => [p.address || '', hoursOf(p)].filter(Boolean).join(' · ')

async function loadPoints() {
  pointsLoading.value = true
  pointsError.value = ''
  const list = await getPointList()
  pointsLoading.value = false
  if (!list) {
    points.value = []
    pointsError.value = '网点列表加载失败'
    return
  }
  points.value = list
}

async function openSwitch() {
  if (phase.value === 'unauth') {
    Taro.showToast({ title: '请先登录', icon: 'none' })
    return
  }
  tempPointId.value = pointId.value
  showSwitch.value = true
  // 已经拉过就不重复请求
  if (!points.value.length) await loadPoints()
}

async function confirmSwitch() {
  const target = points.value.find((p) => p.id === tempPointId.value)
  if (!target) {
    Taro.showToast({ title: '请选择网点', icon: 'none' })
    return
  }
  showSwitch.value = false
  if (target.id === pointId.value) return

  const prev: PointLite | null = pointId.value
    ? { id: pointId.value, name: pointName.value, hours: hours.value, merchantNo: merchantNo.value }
    : null
  const ok = await applyPoint(
    { id: target.id, name: target.pointName, hours: hoursOf(target), merchantNo: target.merchantNo || '' },
    prev,
  )
  if (!ok) {
    Taro.showToast({ title: '切换失败，已恢复原网点', icon: 'none' })
    return
  }
  const { removed, adjusted } = pruneCart()
  if (removed) Taro.showToast({ title: `已移除 ${removed} 件新网点没有的商品`, icon: 'none' })
  else if (adjusted) Taro.showToast({ title: '部分商品数量已按新网点库存调整', icon: 'none' })
  else Taro.showToast({ title: '已切换网点', icon: 'none' })
}

/* ---------------- 跳转 ---------------- */
function goBack() {
  Taro.navigateBack().catch(() => {
    Taro.reLaunch({ url: '/pages/index/index' })
  })
}

/**
 * 下单草稿：确认订单页按这个结构读，字段名不要改。
 * 金额（商品金额 / 配送费 / 上楼费 / 押桶 / 优惠券 / 水票抵扣）全部由确认页调后端试算接口得出，
 * 所以这里不写 total / discount / payable。
 * 订单接口只回 goodsId 不回 specId，所以 items 同时带 specId 和 goodsId。
 */
interface OrderDraft {
  pointId: string
  pointName: string
  merchantNo?: string
  mode: 'delivery' | 'pickup'
  items: Array<{
    specId: string
    goodsId: string
    name: string
    price: number
    qty: number
    unit?: string
    cat?: string
    icon?: string
    tone?: string
  }>
}

function goConfirm() {
  if (!count.value) {
    Taro.showToast({ title: '请先选择商品', icon: 'none' })
    return
  }
  if (phase.value !== 'ready' || !pointId.value) {
    Taro.showToast({ title: '商品加载中，请稍候', icon: 'none' })
    return
  }

  const items = Object.entries(cart.value)
    .map(([id, n]) => {
      const g = goods.value.find((x) => x.id === id)
      // 没有 goodsId 的条目无法和订单列表对上，宁可不带
      if (!g || !g.goodsId) return null
      return {
        specId: g.id,
        goodsId: g.goodsId,
        name: g.name,
        price: g.price,
        qty: n,
        unit: g.unit,
        cat: g.cat,
        icon: g.icon,
        tone: g.tone,
      }
    })
    .filter(Boolean) as OrderDraft['items']

  if (!items.length) {
    Taro.showToast({ title: '商品信息不完整，请重新选择', icon: 'none' })
    return
  }

  showCart.value = false
  const draft: OrderDraft = {
    pointId: pointId.value,
    pointName: pointName.value,
    mode: mode.value,
    items,
  }
  if (merchantNo.value) draft.merchantNo = merchantNo.value

  // 下单上下文通过 storage 传给确认页，避免 URL 过长
  Taro.setStorageSync('qq_order_draft', draft)
  Taro.navigateTo({ url: '/pages/order-confirm/index' })
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.goods {
  min-height: 100vh;
  background: #ffffff;
}

/* ---------- 头部 ---------- */
.hd {
  position: sticky;
  top: 0;
  z-index: 10;
  /* 与「我的订单」保持同一套头部：蓝色渐变 + 白字 */
  background: linear-gradient(90deg, #3d8bff, #1677ff);
}

.hd__bar {
  display: flex;
  align-items: center;
  gap: r(4);
  /* 左侧多留 2px，让返回箭头与下方位置行的图标对齐 */
  padding: 0 r(8) 0 r(10);
}

.hd__back {
  width: r(32);
  height: r(32);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.hd__title {
  font-size: r(17);
  font-weight: 600;
  color: #ffffff;
}

.loc {
  display: flex;
  align-items: center;
  gap: r(8);
  padding: r(4) r(16) r(10) r(16);

  &--tap {
    opacity: 0.8;
  }
}

.loc__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: r(5);
}

.loc__t {
  flex: 1;
  min-width: 0;
  font-size: r(13);
  color: rgba(255, 255, 255, 0.92);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.loc__act {
  flex-shrink: 0;
  font-size: r(13);
  color: #ffffff;
}

.segwrap {
  padding: 0 r(16) r(12);
}

.seg {
  display: flex;
  gap: r(4);
  padding: r(4);
  border-radius: r(20);
  background: rgba(255, 255, 255, 0.18);
}

.seg__i {
  flex: 1;
  height: r(36);
  border-radius: r(18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(15);
  color: rgba(255, 255, 255, 0.9);

  &--on {
    background: #ffffff;
    color: var(--p);
    font-weight: 600;
    box-shadow: 0 r(1) r(4) rgba(11, 76, 176, 0.2);
  }
}

/* ---------- 主体 ---------- */
.main {
  display: flex;
  align-items: flex-start;
}

/* 状态占位：未登录 / 加载中 / 失败 / 该网点暂无商品 */
.state {
  flex: 1;
  min-width: 0;
  padding: r(72) r(24) 0;
  text-align: center;

  &__t {
    display: block;
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(6);
    font-size: r(12);
    line-height: 1.5;
    color: var(--n400);
  }

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: r(36);
    margin-top: r(16);
    padding: 0 r(22);
    border-radius: r(18);
    background: var(--p);
    color: #ffffff;
    font-size: r(13);
    font-weight: 500;

    &--tap {
      background: #0a55be;
    }
  }
}

.cats {
  width: r(88);
  flex-shrink: 0;
  background: #f5f7fa;
  min-height: 100vh;
  padding-bottom: r(180);
}

.cat {
  position: relative;
  padding: r(15) r(6);
  font-size: r(12);
  line-height: r(17);
  color: var(--n500);
  text-align: center;

  &--on {
    background: #ffffff;
    color: var(--n900);
    font-weight: 600;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: r(14);
      bottom: r(14);
      width: r(3);
      border-radius: 0 r(2) r(2) 0;
      background: var(--p);
    }
  }

  &__badge {
    position: absolute;
    top: r(8);
    right: r(6);
    min-width: r(15);
    height: r(15);
    padding: 0 r(4);
    border-radius: r(8);
    background: #f5455c;
    color: #ffffff;
    font-size: r(10);
    line-height: r(15);
    text-align: center;
  }
}

.items {
  flex: 1;
  min-width: 0;
  padding: r(12) r(12) 0;
}

.items__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: r(8);
  padding: 0 r(2) r(8);
}

.items__title {
  display: flex;
  align-items: center;
  gap: r(6);
  min-width: 0;
}

.items__bar {
  width: r(3);
  height: r(14);
  border-radius: r(2);
  background: var(--p);
  flex: none;
}

.items__cat {
  font-size: r(14);
  font-weight: 600;
  color: var(--n900);
}

.items__count {
  flex: none;
  font-size: r(11);
  color: var(--n400);
}

.mtip {
  display: flex;
  align-items: flex-start;
  gap: r(5);
  padding: r(7) r(9);
  margin-bottom: r(4);
  border-radius: r(8);
  background: var(--p-soft);

  &__t {
    flex: 1;
    min-width: 0;
    font-size: r(11);
    line-height: 1.5;
    color: var(--p);
  }
}

.g {
  display: flex;
  gap: r(10);
  padding: r(12) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: none;
  }

  &--off {
    opacity: 0.55;
  }
}

.g__ic {
  position: relative;
  width: r(64);
  height: r(64);
  border-radius: r(12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

.g__badge {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: r(15);
  line-height: r(15);
  text-align: center;
  font-size: r(9);
  color: #ffffff;
  background: rgba(15, 23, 42, 0.42);
}

.g__main {
  flex: 1;
  min-width: 0;
}

.g__n {
  display: block;
  font-size: r(13);
  line-height: r(18);
  font-weight: 600;
  color: var(--n900);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.g__tags {
  display: flex;
  align-items: center;
  gap: r(6);
  margin-top: r(5);
  flex-wrap: wrap;
}

.g__tag {
  flex: none;
  height: r(16);
  padding: 0 r(5);
  border-radius: r(3);
  background: var(--p-soft);
  color: var(--p);
  font-size: r(10);
  line-height: r(16);
}

.g__stock {
  flex: 1;
  min-width: 0;
  font-size: r(10);
  color: var(--n400);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.g__off {
  font-size: r(10);
  color: #d92d20;
}

.g__b {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: r(8);
}

.g__p {
  min-width: 0;
}

.g__price {
  font-size: r(16);
  font-weight: 600;
  color: var(--p);

  &--off {
    color: var(--n400);
  }
}

/* 步进器 */
.stepper {
  display: flex;
  align-items: center;
  gap: r(6);
  flex: none;

  &__btn {
    width: r(26);
    height: r(26);
    border-radius: r(13);
    display: flex;
    align-items: center;
    justify-content: center;

    &--add {
      background: var(--p);
    }

    &--sub {
      border: 1rpx solid #a9caf8;
    }
  }

  &__n {
    min-width: r(16);
    text-align: center;
    font-size: r(13);
    font-weight: 600;
    color: var(--n900);
  }
}

.empty {
  padding: r(48) 0;
  text-align: center;
  font-size: r(12);
  color: var(--n400);
}

.safe-pad {
  height: r(120);
}

/* ---------- 购物车条 ---------- */
.cart {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

.cart__bar {
  display: flex;
  align-items: center;
  gap: r(10);
  margin: r(0) r(12) r(10);
  padding: r(8) r(8) r(8) r(14);
  border-radius: r(30);
  background: #0f172a;
  box-shadow: 0 r(6) r(18) r(-6) rgba(15, 23, 42, 0.45);
}

.cart__ic {
  position: relative;
  flex: none;
  width: r(34);
  height: r(34);
  border-radius: r(17);
  background: rgba(255, 255, 255, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
}

.cart__badge {
  position: absolute;
  top: r(-4);
  right: r(-4);
  min-width: r(16);
  height: r(16);
  padding: 0 r(4);
  border-radius: r(8);
  background: #f5455c;
  color: #ffffff;
  font-size: r(10);
  line-height: r(16);
  text-align: center;
}

.cart__main {
  flex: 1;
  min-width: 0;
}

.cart__total {
  display: block;
  font-size: r(15);
  font-weight: 600;
  color: #ffffff;
}

.cart__sub {
  display: block;
  margin-top: r(1);
  font-size: r(10);
  color: rgba(255, 255, 255, 0.6);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.cart__empty {
  font-size: r(12);
  color: rgba(255, 255, 255, 0.6);
}

.cart__btn {
  flex: none;
  height: r(38);
  padding: 0 r(18);
  border-radius: r(19);
  background: #ffffff;
  color: #0f172a;
  font-size: r(14);
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;

  &--disabled {
    background: rgba(255, 255, 255, 0.16);
    color: rgba(255, 255, 255, 0.5);
  }

  &--tap {
    opacity: 0.8;
  }
}

/* ---------- 购物车弹层 ---------- */
.cs {
  position: fixed;
  left: 0;
  right: 0;
  bottom: r(74);
  z-index: 19;
  margin-bottom: constant(safe-area-inset-bottom);
  margin-bottom: env(safe-area-inset-bottom);
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-6) r(24) rgba(15, 23, 42, 0.16);
  padding-bottom: r(8);

  &__hd {
    display: flex;
    align-items: center;
    gap: r(10);
    height: r(48);
    padding: 0 r(14);
    border-bottom: 1rpx solid var(--line);
  }

  &__t {
    flex: 1;
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__clear {
    font-size: r(12);
    color: var(--n500);
  }

  &__close {
    width: r(26);
    height: r(26);
    border-radius: r(13);
    background: #eef2f7;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #e2e8f0;
    }
  }

  &__body {
    height: 34vh;
  }

  &__inner {
    padding: r(4) r(14) r(8);
  }

  &__end {
    display: block;
    padding: r(12) 0 r(4);
    text-align: center;
    font-size: r(11);
    color: var(--n400);
  }
}

.cl {
  display: flex;
  align-items: center;
  gap: r(10);
  padding: r(10) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: 0;
  }

  &__ic {
    width: r(38);
    height: r(38);
    border-radius: r(9);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__n {
    display: block;
    font-size: r(13);
    color: var(--n900);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__p {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }
}

/* ---------- 切换网点 ---------- */
.sw {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-8) r(32) rgba(15, 23, 42, 0.18);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__hd {
    position: relative;
    height: r(40);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__handle {
    width: r(36);
    height: r(4);
    border-radius: r(2);
    background: #e2e8f0;
  }

  &__close {
    position: absolute;
    right: r(14);
    top: r(10);
    width: r(26);
    height: r(26);
    border-radius: r(13);
    background: #eef2f7;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #e2e8f0;
    }
  }

  &__body {
    padding: 0 r(16) r(14);
  }

  &__t {
    display: block;
    font-size: r(17);
    font-weight: 600;
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--n400);
  }

  &__scroll {
    height: 46vh;
    margin-top: r(10);
  }

  &__inner {
    padding-bottom: r(6);
  }

  &__tip {
    padding: r(28) 0;
    text-align: center;
    font-size: r(12);
    color: var(--n400);
  }

  &__retry {
    margin-left: r(8);
    color: var(--p);
  }

  &__btn {
    height: r(46);
    margin-top: r(10);
    border-radius: r(23);
    background: var(--p);
    color: #ffffff;
    font-size: r(16);
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #0a55be;
    }
  }
}

.sws {
  display: flex;
  align-items: center;
  gap: r(8);
  padding: r(12);
  margin-bottom: r(8);
  border-radius: r(12);
  border: 1rpx solid var(--line);
  background: #ffffff;

  &--on {
    border-color: var(--p);
    background: var(--p-soft);
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__n {
    display: block;
    font-size: r(13);
    font-weight: 500;
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    line-height: 1.5;
    color: var(--n400);
  }
}

/* 单选点：与确认页保持同一套写法 */
.swc__radio {
  flex: none;
  width: r(18);
  height: r(18);
  border-radius: r(9);
  border: 2rpx solid #cbd5e1;
  position: relative;

  &--on {
    border-color: var(--p);

    &::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: r(9);
      height: r(9);
      margin: r(-4.5) 0 0 r(-4.5);
      border-radius: r(5);
      background: var(--p);
    }
  }
}
</style>
