<template>
  <view class="goods">
    <!-- 头部：导航 + 位置 + 配送方式 -->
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
          <text class="loc__t">{{ community }} · {{ station }}</text>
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

        <view v-for="g in visibleGoods" :key="g.id" class="g" :class="{ 'g--off': isOff(g) || soldOut(g) }">
          <view class="g__ic" :style="'background:' + tone(g.tone).bg">
            <AppIcon :name="g.icon" :size="30" :color="tone(g.tone).color" :stroke="1.8" />
            <text v-if="g.deposit" class="g__badge">可押桶</text>
          </view>

          <view class="g__main">
            <text class="g__n">{{ g.name }}</text>

            <view class="g__tags">
              <text class="g__tag">{{ g.tag }}</text>
              <text v-if="isOff(g)" class="g__off">本网点暂不售</text>
              <text v-else-if="soldOut(g)" class="g__off">已售罄</text>
              <text v-else-if="g.ticket" class="g__spec">
                {{ g.ticket.count }} 次 · {{ g.ticket.spec }} · 有效期 {{ g.ticket.days }} 天
              </text>
              <text v-else class="g__stock">
                库存 {{ stockOf(g) > 900 ? '充足' : stockOf(g) }}
              </text>
            </view>

            <view class="g__b">
              <view class="g__p">
                <text class="g__price" :class="{ 'g__price--off': isOff(g) || soldOut(g) }">¥{{ priceOf(g) }}</text>
                <text v-if="g.member" class="g__member">会员 ¥{{ memberOf(g) }}</text>
              </view>

              <view v-if="!isOff(g) && !soldOut(g)" class="stepper">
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
    </view>

    <!-- 购物车条 -->
    <view class="cart">
      <view class="cart__bar">
        <view class="cart__ic" @tap="toggleCart">
          <AppIcon name="cart" :size="24" color="#FFFFFF" :stroke="1.8" />
          <view v-if="count > 0" class="cart__badge"><text>{{ count }}</text></view>
        </view>
        <view class="cart__main" @tap="toggleCart">
          <template v-if="count > 0">
            <text class="cart__total">¥{{ payable }}</text>
            <text class="cart__sub">{{ cartTip }}</text>
          </template>
          <text v-else class="cart__empty">购物车是空的</text>
        </view>
        <view
          class="cart__btn"
          :class="{ 'cart__btn--disabled': !count }"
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
              <text class="cl__p">¥{{ l.price }} / {{ l.unit }}</text>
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
          <text class="cs__end">共 {{ count }} 件 · 商品合计 ¥{{ totalPrice }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 切换社区 / 网点 -->
    <view v-if="showSwitch" class="sw">
      <view class="sw__hd">
        <view class="sw__handle" />
        <view class="sw__close" hover-class="sw__close--tap" @tap="showSwitch = false">
          <AppIcon name="close" :size="16" color="#475569" :stroke="2.1" />
        </view>
      </view>

      <view class="sw__body">
        <text class="sw__t">切换社区 / 网点</text>
        <text class="sw__s">不同网点的价格、库存与起送规则不同</text>

        <scroll-view class="sw__scroll" :scroll-y="true" :show-scrollbar="false">
          <view class="sw__inner">
            <text class="sw__lab">选择社区</text>
            <view
              v-for="(list, name) in COMM_STATIONS"
              :key="name"
              class="swc"
              :class="{ 'swc--on': tempComm === name }"
              @tap="pickComm(String(name))"
            >
              <text class="swc__n">{{ name }}</text>
              <text class="swc__s">{{ list.length }} 个网点</text>
              <view class="swc__radio" :class="{ 'swc__radio--on': tempComm === name }" />
            </view>

            <text class="sw__lab">该社区可选网点</text>
            <view
              v-for="s in tempStations"
              :key="s.station"
              class="sws"
              :class="{ 'sws--on': tempStation === s.station }"
              @tap="tempStation = s.station"
            >
              <view class="sws__main">
                <view class="sws__row">
                  <text class="sws__n">{{ s.station }}</text>
                  <text v-if="s.priceAdj !== 0" class="sws__adj">
                    {{ s.priceAdj > 0 ? '贵' : '便宜' }} ¥{{ Math.abs(s.priceAdj) }}/桶
                  </text>
                </view>
                <text class="sws__s">{{ s.dist }} · {{ s.time }} · {{ s.minOrder }}</text>
              </view>
              <view class="swc__radio" :class="{ 'swc__radio--on': tempStation === s.station }" />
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
import { CATS, COMM_STATIONS, DEFAULT_COMM, GOODS, type Goods } from '../../mock/goods'
import { getNearestPoint, getPointGoods, type PointGoodsData } from '../../services/api'
import { mapPointGoods } from '../../services/goods'

const { statusBarHeight, navBarHeight } = getNavLayout()

/* ---------------- 社区 / 网点 ---------------- */
const community = ref(DEFAULT_COMM)
const station = ref((COMM_STATIONS[DEFAULT_COMM] || [])[0]?.station || '')

/** 服务端选品数据；拿不到就整页退回本地 GOODS，任何环境都能走通 */
const live = ref<PointGoodsData | null>(null)
const pointId = ref('')

/**
 * 水票 / 包月套餐 / 空桶押金 不属于商品模型（走水票表、押桶表），
 * 商品接口不返回，这里沿用本地条目，避免「续购水票」点进来是空列表。
 */
const EXTRA_CATS = ['水票', '包月套餐', '空桶押金']
const EXTRA_GOODS = GOODS.filter((g) => EXTRA_CATS.includes(g.cat))

const liveGoods = computed<Goods[]>(() =>
  live.value ? mapPointGoods(live.value.goods || [], live.value.categories || []) : [],
)

/** 当前页可售商品：接口有数据 = 接口商品 + 本地补充条目；没数据 = 整页 mock */
const allGoods = computed<Goods[]>(() =>
  live.value ? [...liveGoods.value, ...EXTRA_GOODS] : GOODS,
)

/** 服务端推荐网点（需登录）：拿到网点即按 pointId 拉真实商品与库存 */
onMounted(async () => {
  const p = await getNearestPoint()
  if (p?.pointName) station.value = p.pointName
  if (!p?.id) return
  pointId.value = p.id
  const data = await getPointGoods({ pointId: p.id })
  if (data?.goods?.length) {
    live.value = data
    if (data.pointName) station.value = data.pointName
  }
})

/** 左侧分类：接口分类在前，本地补充分类在后 */
const cats = computed(() => {
  if (!live.value) return CATS
  const names = (live.value.categories || []).map((c) => c.categoryName).filter(Boolean)
  return ['全部', ...names.filter((n) => !EXTRA_CATS.includes(n)), ...EXTRA_CATS]
})

const currentStation = computed(
  () => (COMM_STATIONS[community.value] || []).find((s) => s.station === station.value) || null,
)

/** 网点调价只在 mock 场景生效：接口的售价/库存本身就是网点级，不能再浮动 */
const adjust = computed(() => (live.value ? null : currentStation.value))

/** 网点会调价，展示与结算都用调整后的价 */
const priceOf = (g: Goods) => g.price + (adjust.value?.priceAdj || 0)
const memberOf = (g: Goods) => (g.member || 0) + (adjust.value?.priceAdj || 0)
const stockOf = (g: Goods) => Math.max(0, g.stock + (adjust.value?.stockAdj || 0))
const isOff = (g: Goods) => Boolean(adjust.value?.off.includes(g.id))
/** 库存为 0：接口的 availableStock 已经是 stock - lockedStock */
const soldOut = (g: Goods) => !isOff(g) && stockOf(g) <= 0

const mode = ref<'delivery' | 'pickup'>('delivery')

/** 从「续购水票」等入口带参进来时，直接定位到对应分类 */
const CAT_BY_KEY: Record<string, string> = { ticket: '水票', package: '包月套餐' }
const router = useRouter()
const cat = ref(CAT_BY_KEY[router.params?.cat || ''] || '全部')

const modeTip = computed(() =>
  mode.value === 'pickup'
    ? '到店自取免配送费 · 营业 07:30–21:00'
    : currentStation.value?.minOrder || '满 2 桶免费送上门',
)

/* ---------------- 购物车 ---------------- */
const cart = ref<Record<string, number>>({})

const qty = (id: string) => cart.value[id] || 0

const visibleGoods = computed(() =>
  cat.value === '全部' ? allGoods.value : allGoods.value.filter((g) => g.cat === cat.value),
)

const catCount = (name: string) => {
  const list = name === '全部' ? allGoods.value : allGoods.value.filter((g) => g.cat === name)
  return list.reduce((s, g) => s + qty(g.id), 0)
}

function pickCat(c: string) {
  cat.value = c
}

const count = computed(() => Object.values(cart.value).reduce((s, n) => s + n, 0))

const totalPrice = computed(() =>
  Object.entries(cart.value).reduce((s, [id, n]) => {
    const g = allGoods.value.find((x) => x.id === id)
    return s + (g ? priceOf(g) * n : 0)
  }, 0),
)

/** 首单立减 5 元 */
const discount = computed(() => (totalPrice.value > 0 ? 5 : 0))
const payable = computed(() => Math.max(0, totalPrice.value - discount.value))

const barrels = computed(() =>
  Object.entries(cart.value).reduce((s, [id, n]) => {
    const g = allGoods.value.find((x) => x.id === id)
    // 桶装水才算「桶」，箱装/饮水机不计入免配送门槛
    return s + (g && isBarrel(g) ? n : 0)
  }, 0),
)

const cartTip = computed(() => {
  const parts: string[] = []
  if (discount.value > 0) parts.push(`已减 ${discount.value} 元`)
  if (barrels.value >= 2) parts.push('满 2 桶免配送')
  else if (barrels.value === 1) parts.push('再买 1 桶免配送')
  return parts.length ? parts.join(' · ') : '选好水，30 分钟送到家'
})

/** 桶装水判定：接口按 goodsType=1 / unit=桶，mock 按分类「饮用水」 */
const isBarrel = (g: Goods) =>
  g.unit === '桶' || g.cat === '饮用水' || g.cat.includes('桶装')

/** 单位：接口给了就用（桶/箱/台），没给按分类推断 */
const unitOf = (g?: Goods) => g?.unit || (g && isBarrel(g) ? '桶' : '份')

const cartLines = computed(() =>
  Object.entries(cart.value)
    .map(([id, n]) => {
      const g = allGoods.value.find((x) => x.id === id)
      if (!g) return null
      return {
        id,
        name: g.name,
        qty: n,
        price: priceOf(g),
        unit: unitOf(g),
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

function add(g: Goods) {
  if (isOff(g)) {
    Taro.showToast({ title: '本网点暂不售该商品', icon: 'none' })
    return
  }
  if (soldOut(g)) {
    Taro.showToast({ title: '该商品已售罄', icon: 'none' })
    return
  }
  const stock = stockOf(g)
  if (stock > 0 && (cart.value[g.id] || 0) >= stock) {
    Taro.showToast({ title: `本网点仅剩 ${stock} 件`, icon: 'none' })
    return
  }
  cart.value = { ...cart.value, [g.id]: (cart.value[g.id] || 0) + 1 }
}

function sub(g: Goods) {
  subById(g.id)
}

function addById(id: string) {
  const g = allGoods.value.find((x) => x.id === id)
  if (g) add(g)
}

function subById(id: string) {
  const next = (cart.value[id] || 0) - 1
  const copy = { ...cart.value }
  if (next <= 0) delete copy[id]
  else copy[id] = next
  cart.value = copy
}

const showCart = ref(false)

function toggleCart() {
  if (!count.value) {
    Taro.showToast({ title: '先挑几桶水吧', icon: 'none' })
    return
  }
  showCart.value = !showCart.value
}

function clearCart() {
  cart.value = {}
  showCart.value = false
  Taro.showToast({ title: '已清空购物车', icon: 'none' })
}

/* ---------------- 切换社区 / 网点 ---------------- */
const showSwitch = ref(false)
const tempComm = ref(community.value)
const tempStation = ref(station.value)

const tempStations = computed(() => COMM_STATIONS[tempComm.value] || [])

function openSwitch() {
  tempComm.value = community.value
  tempStation.value = station.value
  showSwitch.value = true
}

function pickComm(name: string) {
  tempComm.value = name
  // 换社区后网点必须跟着换，否则会出现"这个社区下没有该网点"的空态
  tempStation.value = (COMM_STATIONS[name] || [])[0]?.station || ''
}

function confirmSwitch() {
  if (!tempStation.value) {
    Taro.showToast({ title: '请选择网点', icon: 'none' })
    return
  }
  community.value = tempComm.value
  station.value = tempStation.value
  showSwitch.value = false

  // 新网点不售的商品从购物车移除，避免带着不可售商品去结算
  const offIds = Object.keys(cart.value).filter((id) => {
    const g = allGoods.value.find((x) => x.id === id)
    return g ? isOff(g) : true
  })
  if (offIds.length) {
    const copy = { ...cart.value }
    offIds.forEach((id) => delete copy[id])
    cart.value = copy
    Taro.showToast({ title: `已移除 ${offIds.length} 件本网点暂不售商品`, icon: 'none' })
    return
  }
  Taro.showToast({ title: '已切换网点', icon: 'none' })
}

/* ---------------- 跳转 ---------------- */
function goBack() {
  Taro.navigateBack().catch(() => {
    Taro.reLaunch({ url: '/pages/index/index' })
  })
}

function goConfirm() {
  if (!count.value) {
    Taro.showToast({ title: '请先选择商品', icon: 'none' })
    return
  }
  showCart.value = false
  // 下单上下文通过 storage 传给确认页，避免 URL 过长
  Taro.setStorageSync('qq_order_draft', {
    community: community.value,
    station: station.value,
    mode: mode.value,
    items: Object.entries(cart.value).map(([id, n]) => {
      const g = allGoods.value.find((x) => x.id === id)
      return {
        id,
        name: g?.name,
        price: g ? priceOf(g) : 0,
        qty: n,
        cat: g?.cat,
        icon: g?.icon,
        tone: g?.tone,
      }
    }),
    total: totalPrice.value,
    discount: discount.value,
    payable: payable.value,
  })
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

.g__spec,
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

.g__member {
  display: block;
  margin-top: r(1);
  font-size: r(10);
  color: var(--n400);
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

/* ---------- 切换社区 / 网点 ---------- */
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

  &__lab {
    display: block;
    margin: r(6) 0 r(8);
    font-size: r(11);
    color: var(--n500);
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

.swc {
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

  &__n {
    font-size: r(13);
    font-weight: 500;
    color: var(--n900);
  }

  &__s {
    flex: 1;
    min-width: 0;
    font-size: r(11);
    color: var(--n400);
  }

  /* 单选点：与确认页保持同一套写法 */
  &__radio {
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

  &__row {
    display: flex;
    align-items: center;
    gap: r(6);
  }

  &__n {
    font-size: r(13);
    font-weight: 500;
    color: var(--n900);
  }

  &__adj {
    flex: none;
    height: r(18);
    padding: 0 r(5);
    border-radius: r(3);
    background: #fdf3e4;
    color: #b45309;
    font-size: r(11);
    line-height: r(18);
  }

  &__s {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    line-height: 1.5;
    color: var(--n400);
  }
}
</style>
