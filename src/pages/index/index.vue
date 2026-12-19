<template>
  <view class="home">
    <!-- 吸顶导航：初始透明浮于海报，滚动后变白底 -->
    <view
      class="topbar"
      :class="{ 'topbar--stuck': stuck }"
      :style="'padding-top:' + statusBarHeight + 'px'"
    >
      <view class="topbar__bar" :style="'height:' + navBarHeight + 'px'">
        <view v-if="!stuck" class="topbar__brand">
          <AppIcon name="drop" :size="20" :color="stuck ? '#0F172A' : '#ffffff'" :stroke="1.6" />
          <text class="topbar__name" :class="{ 'topbar__name--dark': stuck }">{{ brandName }}</text>
        </view>
        <view v-else class="topbar__comm" @tap="goGoods">
          <text class="topbar__name topbar__name--dark">{{ topTitle }}</text>
          <AppIcon name="chevd" :size="16" color="#0F172A" :stroke="1.8" />
        </view>
      </view>
    </view>

    <!-- 首页轮播暂不展示（接口 getBanners 已可用，需要时再接回） -->

    <!-- 主视觉海报 -->
    <view class="poster" :style="'padding-top:' + headerHeight + 'px'">
      <view class="poster__wave poster__wave--1" />
      <view class="poster__wave poster__wave--2" />
      <view class="poster__body">
        <text class="poster__eyebrow">WATER DELIVERY</text>
        <text class="poster__title">社区送水</text>
        <view class="poster__badge">
          <text>一键叫水 · 送水上门</text>
        </view>
        <!-- 统计接口失败就整块隐藏，不用假数字顶替 -->
        <view v-if="stats" class="poster__stats">
          <view class="poster__stat">
            <text>累计送水</text>
            <text class="poster__num">{{ fmtNum(stats.totalBucketCount) }}</text>
            <text class="poster__unit">桶</text>
          </view>
          <view class="poster__stat poster__stat--r">
            <text>服务家庭</text>
            <text class="poster__num">{{ fmtNum(stats.totalUserCount) }}</text>
            <text class="poster__unit">户</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 下单主卡片：送水上门 / 网点自取 -->
    <view class="entry">
      <view class="entry__card">
      <view class="entry__tabs">
        <view
          class="entry__indicator"
          :class="{ 'entry__indicator--right': mode === 'pickup' }"
        />
        <view
          class="entry__tab"
          :class="{ 'entry__tab--on': mode === 'delivery' }"
          hover-class="entry__tab--tap"
          :hover-stay-time="80"
          @tap="setMode('delivery')"
        >
          <AppIcon
            name="truck"
            :size="16"
            :color="mode === 'delivery' ? '#0F62D6' : '#FFFFFF'"
            :stroke="1.8"
          />
          <text>送水上门</text>
        </view>
        <view
          class="entry__tab"
          :class="{ 'entry__tab--on': mode === 'pickup' }"
          hover-class="entry__tab--tap"
          :hover-stay-time="80"
          @tap="setMode('pickup')"
        >
          <AppIcon
            name="store"
            :size="16"
            :color="mode === 'pickup' ? '#0F62D6' : '#FFFFFF'"
            :stroke="1.8"
          />
          <text>网点自取</text>
        </view>
      </view>

      <view class="entry__body">
        <text class="entry__label">{{ mode === 'delivery' ? '选择服务社区' : '选择自取网点' }}</text>
        <!-- 点一下重新匹配网点（接口失败 / 未登录时的重试入口） -->
        <view class="entry__loc" @tap="retryPoint">
          <view class="entry__loc-main">
            <text class="entry__comm">{{ pointTitle }}</text>
            <text class="entry__desc">{{ pointDesc }}</text>
          </view>
          <view class="entry__pin">
            <AppIcon name="pin" :size="16" color="#0F62D6" />
          </view>
        </view>
        <view class="entry__tip">
          <AppIcon name="bell" :size="14" color="#0F62D6" :stroke="1.6" />
          <text class="entry__tip-txt">{{ modeTip }}</text>
        </view>
        <view class="entry__cta" hover-class="entry__cta--tap" @tap="goGoods">
          <text>立即下单</text>
        </view>
        <text class="entry__note">在线挑选商品 · 送水上门或到店自取</text>
      </view>
      </view>
    </view>

    <!-- 快捷入口（水票兑换后端没有功能，已去掉） -->
    <view class="quick3">
      <view class="quick3__item" hover-class="quick3__item--tap" @tap="onQuick('order')">
        <view class="quick3__ic" style="background: #dde8ff">
          <AppIcon name="cart" :size="20" color="#1668F0" />
        </view>
        <text class="quick3__txt">立即下单</text>
      </view>
      <view class="quick3__item" hover-class="quick3__item--tap" @tap="onQuick('recycle')">
        <view class="quick3__ic" style="background: #dbf2e6">
          <AppIcon name="recycle" :size="20" color="#0F9D63" />
        </view>
        <text class="quick3__txt">空桶回收</text>
      </view>
      <view class="quick3__item" hover-class="quick3__item--tap" @tap="onQuick('coupon')">
        <view class="quick3__ic" style="background: #fde1e3">
          <AppIcon name="coupon" :size="20" color="#E0354B" />
        </view>
        <text class="quick3__txt">领券中心</text>
      </view>
    </view>

    <!-- 再来一单：数据来自最近一笔订单；接口返回 null（没有订单 / 失败）时给去下单的入口 -->
    <view v-if="orderLoaded" class="reorder" hover-class="reorder--tap" @tap="onReorder">
      <view class="reorder__ic">
        <AppIcon name="clock" :size="20" color="#0F62D6" />
      </view>
      <view class="reorder__main">
        <text class="reorder__title">{{ orderTitle }}</text>
        <text class="reorder__desc">{{ orderDesc }}</text>
      </view>
      <view class="reorder__btn"><text>{{ latestOrder ? '复购' : '去下单' }}</text></view>
    </view>

    <!-- 品牌公告：接口没有数据就整块隐藏 -->
    <view v-if="noticeText" class="notice">
      <view class="notice__head">
        <AppIcon name="bell" :size="16" color="#0F62D6" />
        <text class="notice__title">品牌公告</text>
      </view>
      <text class="notice__body">{{ noticeText }}</text>
    </view>

    <!-- 底部导航 -->
    <TabBar active="home" />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro, { useDidShow, usePageScroll } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'
import { getNavLayout } from '../../utils/layout'
import {
  getHomeStatistics,
  getLatestOrder,
  getNearestPoint,
  getNotices,
  type HomeStatistics,
  type MyOrder,
  type PointInfo,
} from '../../services/api'
import { ensureSession } from '../../services/auth'
import { brandDeliveryNotice, brandName, loadBrand } from '../../services/brand'

/** 吸顶触发阈值（设备 px） */
const STICKY_AT = 140

const { statusBarHeight, navBarHeight, headerHeight } = getNavLayout()

const stuck = ref(false)

usePageScroll((res) => {
  const next = res.scrollTop > STICKY_AT
  if (next !== stuck.value) stuck.value = next
})

type Mode = 'delivery' | 'pickup'

const mode = ref<Mode>('delivery')

function setMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
}

/** 选品页：网点切换在选品页里，所以「切换社区」也跳这里 */
function goGoods() {
  Taro.navigateTo({ url: '/pages/goods/index' })
}

/* ---------------- 服务端数据（失败就隐藏对应模块，不用假数据顶替） ---------------- */
const fmtNum = (n: number) => String(n ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/** 首页统计；接口失败时为 null，海报上的统计块整体隐藏 */
const stats = ref<HomeStatistics | null>(null)

/** 公告正文；有标题就拼在正文前面 */
const noticeText = ref('')

/* ---------------- 社区 / 网点（需登录） ---------------- */
const point = ref<PointInfo | null>(null)
const pointLoading = ref(true)
/** 防止连续点击时旧请求覆盖新结果 */
let pointSeq = 0

async function loadPoint() {
  const seq = ++pointSeq
  pointLoading.value = true
  // /user/nearestPoint 需要登录：先保证有 token，再取网点
  const ok = await ensureSession()
  if (seq !== pointSeq) return
  if (!ok) {
    point.value = null
    pointLoading.value = false
    return
  }
  const p = await getNearestPoint()
  if (seq !== pointSeq) return
  point.value = p && p.id ? p : null
  pointLoading.value = false
}

/** 点一下位置行重新匹配网点 */
function retryPoint() {
  void loadPoint()
}

function fmtDistance(m?: number | null): string {
  if (typeof m !== 'number' || !Number.isFinite(m) || m < 0) return ''
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m)}m`
}

const pointTitle = computed(() => point.value?.pointName || '暂未匹配到网点')

const pointDesc = computed(() => {
  const p = point.value
  if (!p) {
    return pointLoading.value ? '正在为你匹配附近网点…' : '定位后为你匹配附近网点，也可到选品页切换'
  }
  // 只展示后端真实返回的地址 / 距离；没有距离（未授权定位）就不写
  return [p.address, fmtDistance(p.distance)].filter(Boolean).join(' · ') || '以选品页展示的网点信息为准'
})

const topTitle = computed(() => point.value?.pointName || '附近网点')

/**
 * 配送说明：后端没有配送规则接口（配送费、上楼费由确认订单接口试算），
 * 这里不再写具体数字；有品牌配置的配送说明就优先显示它。
 */
const modeTip = computed(() => {
  if (brandDeliveryNotice.value) return brandDeliveryNotice.value
  if (mode.value === 'pickup') {
    const p = point.value
    const hours = p?.businessStartTime && p?.businessEndTime ? `营业时间 ${p.businessStartTime}–${p.businessEndTime}` : ''
    return hours ? `到店自取 · ${hours}` : '到店自取，营业时间以网点信息为准'
  }
  return '配送费、上楼费以下单页试算结果为准'
})

/* ---------------- 再来一单（需登录） ---------------- */
const latestOrder = ref<MyOrder | null>(null)
const orderLoaded = ref(false)

async function loadLatestOrder() {
  const ok = await ensureSession()
  if (!ok) {
    latestOrder.value = null
    orderLoaded.value = true
    return
  }
  // 没有订单时后端 data 为 null；接口失败时 requestOrNull 也返回 null，两者这里同样处理
  const o = await getLatestOrder()
  latestOrder.value = o && o.id ? o : null
  orderLoaded.value = true
}

function fmtTime(s?: string): string {
  if (!s) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s)
  return m ? `${m[2]}-${m[3]} ${m[4]}:${m[5]}` : s
}

const orderTitle = computed(() => {
  const o = latestOrder.value
  if (!o) return '还没有订单'
  const first = o.items && o.items[0]
  const name = first?.goodsName || '商品'
  const total = Number(o.totalNum) || 0
  return `再来一单：${name}${total > 0 ? ` · 共 ${total} 件` : ''}`
})

const orderDesc = computed(() => {
  const o = latestOrder.value
  if (!o) return '去选品页下一单吧'
  return [o.pointName, fmtTime(o.createTime)].filter(Boolean).join(' · ')
})

/**
 * 复购：订单接口不回 specId，拼不出下单草稿（原来的 qq_order_draft 逻辑已删），
 * 统一跳选品页，由选品页按该网点重新加载商品。
 */
function onReorder() {
  const o = latestOrder.value
  if (!o || !o.pointId) {
    Taro.navigateTo({ url: '/pages/goods/index' })
    return
  }
  Taro.navigateTo({ url: '/pages/goods/index?pointId=' + encodeURIComponent(o.pointId) })
}

/* ---------------- 快捷入口 ---------------- */
/**
 * 快捷入口：三个都有真实落地页。
 * 「水票兑换」后端没有功能，已去掉；
 * 原来三块硬编码优惠活动（买水票 10+1 / 新人 5 元首单立减 / 包月 8 桶 ¥136）后端没有活动接口，也已整块删除。
 */
const QUICK_PAGE: Record<string, string> = {
  order: '/pages/goods/index',
  recycle: '/pages/deposit/index',
  coupon: '/pages/coupons/index',
}

function onQuick(key: string) {
  const url = QUICK_PAGE[key]
  if (!url) return
  Taro.navigateTo({ url })
}

/* ---------------- 加载 ---------------- */
/** 首页首次加载是否完成：之后从下单页返回时才会刷新最近订单 */
let ready = false

onMounted(async () => {
  void loadBrand()
  const [st, notices] = await Promise.all([
    getHomeStatistics(),
    getNotices(1),
    loadPoint(),
    loadLatestOrder(),
  ])
  // 如实展示后端数值（联调环境基数很小），不再用兜底大数
  stats.value = st && st.totalBucketCount != null && st.totalUserCount != null ? st : null
  const n = notices && notices[0]
  if (n) noticeText.value = [n.title, n.content].filter(Boolean).join('：')
  ready = true
})

// 下单后返回首页：刷新「再来一单」，避免还显示旧订单
useDidShow(() => {
  if (ready) void loadLatestOrder()
})
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.home {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
}

/* ---------- 吸顶导航 ---------- */
.topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 20;
  transition: background-color 0.18s ease, box-shadow 0.18s ease;

  &--stuck {
    background: rgba(255, 255, 255, 0.97);
    box-shadow: 0 1rpx 0 rgba(15, 23, 42, 0.07);
  }

  &__bar {
    display: flex;
    align-items: center;
    padding: 0 r(16);
  }

  &__brand,
  &__comm {
    display: flex;
    align-items: center;
    gap: r(6);
    /* 右侧给系统胶囊让位，避免标题被压 */
    padding-right: r(95);
  }

  &__name {
    font-size: r(16);
    font-weight: 600;
    color: #ffffff;
    letter-spacing: 0.01em;

    &--dark {
      color: var(--n900);
    }
  }
}

/* ---------- 海报 ---------- */
.poster {
  position: relative;
  overflow: hidden;
  padding-bottom: r(58);
  background: linear-gradient(168deg, #2a7ff0 0%, #0f62d6 56%, #0b4cb0 100%);

  &__wave {
    position: absolute;
    left: -12%;
    right: -12%;
    border-radius: 50% 50% 0 0 / 100% 100% 0 0;

    &--1 {
      bottom: r(10);
      height: r(70);
      background: rgba(255, 255, 255, 0.07);
    }

    &--2 {
      bottom: r(-18);
      height: r(60);
      background: rgba(255, 255, 255, 0.06);
    }
  }

  &__body {
    position: relative;
    padding: 0 r(16);
    text-align: center;
  }

  &__eyebrow {
    display: block;
    margin-top: r(6);
    font-size: r(11);
    letter-spacing: r(4);
    color: rgba(255, 255, 255, 0.66);
    font-weight: 500;
  }

  &__title {
    display: block;
    margin-top: r(7);
    font-size: r(30);
    line-height: 1.25;
    font-weight: 600;
    letter-spacing: r(3);
    color: #ffffff;
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    height: r(28);
    margin-top: r(12);
    padding: 0 r(14);
    border-radius: r(14);
    background: #ffffff;
    color: var(--p);
    font-size: r(13);
    font-weight: 500;
    letter-spacing: r(1);
  }

  &__stats {
    display: flex;
    align-items: center;
    height: r(44);
    margin-top: r(14);
    border-radius: r(12);
    background: rgba(255, 255, 255, 0.14);
    border: 1rpx solid rgba(255, 255, 255, 0.2);
    color: #ffffff;
    font-size: r(12);
  }

  &__stat {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: r(5);

    &--r {
      border-left: 1rpx solid rgba(255, 255, 255, 0.22);
    }
  }

  &__num {
    font-size: r(15);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  &__unit {
    color: rgba(255, 255, 255, 0.82);
  }
}

/* ---------- 下单主卡 ---------- */
.entry {
  position: relative;
  z-index: 2;
  margin-top: r(-46);
  padding: 0 r(12);

  &__card {
    background: #ffffff;
    border-radius: r(14) r(14) r(16) r(16);
    box-shadow: 0 r(8) r(24) r(-10) rgba(11, 76, 176, 0.22);
    overflow: hidden;
  }

  &__tabs {
    position: relative;
    display: flex;
  }

  /* 跟随选中项滑动的指示条 */
  &__indicator {
    position: absolute;
    left: 0;
    bottom: 0;
    z-index: 2;
    width: 50%;
    height: r(3);
    display: flex;
    justify-content: center;
    transition: transform 0.22s cubic-bezier(0.4, 0, 0.2, 1);

    &--right {
      transform: translateX(100%);
    }

    &::after {
      content: '';
      width: r(46);
      height: r(3);
      border-radius: r(2);
      background: var(--p);
    }
  }

  &__tab {
    position: relative;
    flex: 1;
    height: r(46);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: r(5);
    background: #ffffff;
    color: var(--n500);
    font-size: r(15);

    &--on {
      color: var(--p);
      font-weight: 600;
    }

    &--tap {
      opacity: 0.7;
    }
  }

  &__body {
    padding: r(14);
  }

  &__label {
    display: block;
    font-size: r(11);
    line-height: r(16);
    color: var(--n500);
  }

  &__loc {
    display: flex;
    align-items: flex-start;
    gap: r(8);
    margin-top: r(3);
  }

  &__loc-main {
    flex: 1;
    min-width: 0;
  }

  &__comm {
    display: block;
    font-size: r(18);
    line-height: r(24);
    font-weight: 600;
    color: var(--n900);
    letter-spacing: -0.01em;
  }

  &__desc {
    display: block;
    margin-top: r(3);
    font-size: r(12);
    line-height: r(18);
    color: var(--n500);
  }

  &__pin {
    width: r(32);
    height: r(32);
    border-radius: r(16);
    background: var(--p-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__tip {
    display: flex;
    align-items: flex-start;
    gap: r(6);
    margin-top: r(10);
    padding: r(7) r(10);
    border-radius: r(8);
    background: var(--p-soft);
  }

  &__tip-txt {
    flex: 1;
    font-size: r(12);
    line-height: 1.6;
    color: var(--p);
  }

  &__cta {
    height: r(44);
    margin-top: r(12);
    border-radius: r(24);
    background: var(--p);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(16);
    font-weight: 500;
    color: #ffffff;

    &--tap {
      background: var(--p-dark);
    }
  }

  &__note {
    display: block;
    margin-top: r(8);
    text-align: center;
    font-size: r(11);
    color: var(--n400);
  }
}

/* ---------- 快捷入口 ---------- */
.quick3 {
  display: flex;
  gap: r(8);
  padding: r(16) r(12) 0;

  &__item {
    flex: 1;
    height: r(62);
    background: #ffffff;
    border-radius: r(14);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: r(8);
    box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

    &--tap {
      opacity: 0.7;
    }
  }

  &__ic {
    width: r(32);
    height: r(32);
    border-radius: r(11);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__txt {
    font-size: r(14);
    color: var(--n900);
  }
}

/* ---------- 再来一单 ---------- */
.reorder {
  display: flex;
  align-items: center;
  gap: r(12);
  margin: r(12) r(12) 0;
  padding: r(12);
  background: #ffffff;
  border-radius: r(12);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  &--tap {
    opacity: 0.85;
  }

  &__ic {
    width: r(36);
    height: r(36);
    border-radius: r(18);
    background: var(--p-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__title {
    display: block;
    font-size: r(14);
    line-height: r(21);
    font-weight: 500;
    color: var(--n900);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__desc {
    display: block;
    margin-top: r(2);
    font-size: r(12);
    line-height: r(18);
    color: var(--n500);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__btn {
    flex-shrink: 0;
    height: r(28);
    padding: 0 r(12);
    border-radius: r(14);
    background: var(--p);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(12);
    color: #ffffff;
  }
}

/* ---------- 品牌公告 ---------- */
.notice {
  margin: r(12) r(12) 0;
  padding: r(12);
  background: #ffffff;
  border-radius: r(12);

  &__head {
    display: flex;
    align-items: center;
    gap: r(6);
  }

  &__title {
    font-size: r(14);
    font-weight: 600;
    color: var(--n900);
  }

  &__body {
    display: block;
    margin-top: r(6);
    font-size: r(12);
    line-height: 1.7;
    color: var(--n500);
  }
}

/* ---------- 底部导航 ---------- */
</style>
