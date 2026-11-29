<template>
  <view class="detail">
    <!-- 浅蓝导航栏 -->
    <view class="nav" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="nav__bar" :style="'height:' + navBarHeight + 'px'">
        <view class="nav__back" @tap="goBack">
          <AppIcon name="back" :size="20" color="#0F172A" :stroke="2" />
        </view>
        <text class="nav__title">订单详情</text>
      </view>
    </view>

    <!-- 状态区 -->
    <view class="status">
      <view class="status__row">
        <text class="status__t">{{ order ? order.stName : '订单不存在' }}</text>
        <text v-if="order?.eta" class="status__eta">{{ order.eta }}</text>
      </view>
      <text class="status__d">{{ order?.desc }}</text>

      <view class="steps">
        <view v-for="i in 4" :key="i" class="steps__s" :class="{ 'steps__s--on': i <= stepDone }" />
      </view>
      <view class="steps__labels">
        <text v-for="(lb, i) in STEP_LABELS" :key="lb" :class="{ 'steps__lb--on': i + 1 <= stepDone }">
          {{ lb }}
        </text>
      </view>
    </view>

    <view v-if="order" class="body">
      <!-- 配送员 -->
      <view v-if="order.courier" class="card courier">
        <view class="courier__av">
          <AppIcon name="truck" :size="22" color="#B45309" :stroke="1.8" />
        </view>
        <view class="courier__main">
          <text class="courier__name">配送员 {{ order.courier }}</text>
          <text class="courier__info">{{ order.courierInfo }}</text>
        </view>
        <view class="courier__call" hover-class="courier__call--tap" @tap="callCourier">
          <AppIcon name="phone" :size="16" color="#0F62D6" :stroke="1.8" />
        </view>
      </view>

      <!-- 履约进度 -->
      <view class="card">
        <text class="card__t">履约进度</text>
        <view class="tl">
          <view
            v-for="(s, i) in timeline"
            :key="i"
            class="tl__i"
            :class="{ 'tl__i--done': s.done }"
          >
            <view class="tl__dot" />
            <text class="tl__t">{{ s.t }}</text>
            <text class="tl__d">{{ s.d }}</text>
          </view>
        </view>
      </view>

      <!-- 空桶核销 -->
      <view v-if="order.barrel" class="card">
        <view class="card__hd">
          <text class="card__t">空桶核销</text>
          <text class="card__tag">签收时确认</text>
        </view>
        <view class="barrel">
          <view class="barrel__i">
            <text class="barrel__n">{{ order.barrel.should }}</text>
            <text class="barrel__l">应收空桶</text>
          </view>
          <view class="barrel__i">
            <text class="barrel__n barrel__n--blue">{{ order.barrel.paid }}</text>
            <text class="barrel__l">已预付押金</text>
          </view>
          <view class="barrel__i">
            <text class="barrel__n">{{ order.barrel.owe }}</text>
            <text class="barrel__l">欠桶</text>
          </view>
        </view>
        <view class="barrel__line" />
        <text class="barrel__note">{{ barrelNote }}</text>
      </view>

      <!-- 商品与费用 -->
      <view class="card">
        <view class="card__hd">
          <text class="card__t">{{ order.station }}</text>
          <text class="card__sub">{{ order.comm }}</text>
        </view>
        <view v-for="(it, i) in order.items" :key="i" class="goods">
          <view class="goods__ic" :style="'background:' + tone(it.tone).bg">
            <AppIcon :name="it.icon" :size="21" :color="tone(it.tone).color" :stroke="1.8" />
          </view>
          <view class="goods__main">
            <text class="goods__n">{{ it.name }}</text>
            <text class="goods__p">¥{{ it.price.toFixed(2) }} × {{ it.qty }}</text>
          </view>
          <text class="goods__sum">¥{{ (it.price * it.qty).toFixed(2) }}</text>
        </view>
        <view class="sums">
          <view class="sums__row">
            <text class="sums__k">商品合计</text>
            <text class="sums__v">¥{{ itemsTotal.toFixed(2) }}</text>
          </view>
          <view v-if="discount > 0" class="sums__row">
            <text class="sums__k">优惠</text>
            <text class="sums__v sums__v--cut">-¥{{ discount.toFixed(2) }}</text>
          </view>
        </view>
        <view class="total">
          <text class="total__k">{{ order.payWay }} · 实付</text>
          <text class="total__v">¥{{ order.pay.toFixed(2) }}</text>
        </view>
        <view class="meta">
          <view class="meta__row">
            <text class="meta__k">配送方式</text>
            <text class="meta__v">{{ order.modeName }} · {{ order.addr }}</text>
          </view>
          <view v-if="order.pickupCode" class="meta__row">
            <text class="meta__k">取件码</text>
            <text class="meta__v meta__v--code">{{ order.pickupCode }}</text>
          </view>
          <view class="meta__row">
            <text class="meta__k">下单时间</text>
            <text class="meta__v">{{ order.time }}</text>
          </view>
          <view class="meta__row">
            <text class="meta__k">订单编号</text>
            <text class="meta__v">{{ order.id }}</text>
          </view>
        </view>
      </view>

      <view class="safe-pad" />
    </view>

    <!-- 底部操作 -->
    <view v-if="order" class="bar">
      <view class="bar__inner">
        <view class="bar__btn bar__btn--ghost" hover-class="bar__btn--tap" @tap="onSecondary">
          <text>{{ secondaryText }}</text>
        </view>
        <view class="bar__btn bar__btn--primary" hover-class="bar__btn--tap" @tap="onPrimary">
          <text>{{ primaryText }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Taro, { useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { findOrder, tone, type Order } from '../../mock/orders'

const { statusBarHeight, navBarHeight } = getNavLayout()

const router = useRouter()
const orderId = String(router.params?.id || '')
const order: Order | undefined = findOrder(orderId)

const STEP_LABELS = ['已支付', '已接单', '配送中', '已送达']

/** 已完成到第几步（1-4） */
const stepDone = computed(() => {
  if (!order) return 0
  if (order.st === 'pending') return 1
  if (order.st === 'delivering') return 3
  if (order.st === 'pickup') return 3
  return 4
})

const timeline = computed(() => {
  if (!order) return []
  const o = order
  const base = [
    { t: '已下单 · 已支付', d: `${o.time.slice(5)} · ${o.payWay} ¥${o.pay.toFixed(2)}`, done: true },
  ]
  if (o.st === 'pending') {
    return [
      ...base,
      { t: '等待商家接单', d: o.station, done: false },
      { t: '安排配送', d: '接单后立即安排配送员', done: false },
      { t: '已送达并回收空桶', d: '待送达', done: false },
    ]
  }
  if (o.st === 'delivering') {
    return [
      ...base,
      { t: '商家已接单', d: `11-23 08:42 · ${o.station}`, done: true },
      { t: '已指派李师傅', d: '11-23 09:10 · 手动指派', done: true },
      { t: '配送中', d: `11-23 09:35 · 预计 ${o.eta || '30 分钟内'}`, done: true },
      { t: '已送达并回收空桶', d: '待签收', done: false },
    ]
  }
  if (o.st === 'pickup') {
    return [
      ...base,
      { t: '商家已接单', d: o.station, done: true },
      { t: '商品已备好', d: `取件码 ${o.pickupCode || ''}`, done: true },
      { t: '已自取完成', d: '店员核销后完成', done: false },
    ]
  }
  return [
    ...base,
    { t: '商家已接单', d: o.station, done: true },
    { t: '配送完成', d: o.desc, done: true },
    { t: '已送达并回收空桶', d: '核对无误', done: true },
  ]
})

const barrelNote = computed(() => {
  const b = order?.barrel
  if (!b) return ''
  if (b.owe > 0) return `还有 ${b.owe} 个空桶未归还，请在下一次配送时交回。`
  if (b.deposit > 0) {
    return `签收时请当面交回 ${b.should} 个空桶，配送员确认后押金 ¥${b.deposit} 原路退回。`
  }
  return `签收时请当面交回 ${b.should} 个空桶，配送员确认后订单完成。`
})

const itemsTotal = computed(() =>
  order ? order.items.reduce((s, it) => s + it.price * it.qty, 0) : 0,
)

const discount = computed(() =>
  order ? Math.max(0, Math.round((itemsTotal.value - order.pay) * 100) / 100) : 0,
)

const isDelivering = computed(() => order?.st === 'delivering')
const isPending = computed(() => order?.st === 'pending')

const primaryText = computed(() => {
  if (!order) return ''
  if (isDelivering.value) return '联系配送员'
  if (order.st === 'pending') return '联系客服'
  if (order.st === 'pickup') return '联系网点'
  return '再来一单'
})

const secondaryText = computed(() => {
  if (isPending.value) return '取消订单'
  return '申请售后'
})

function goBack() {
  Taro.navigateBack().catch(() => {
    Taro.reLaunch({ url: '/pages/orders/index' })
  })
}

function callCourier() {
  Taro.makePhoneCall({ phoneNumber: '15800002266' }).catch(() => {})
}

function onPrimary() {
  if (!order) return
  if (isDelivering.value) {
    callCourier()
    return
  }
  if (order.st === 'pending' || order.st === 'pickup') {
    Taro.makePhoneCall({ phoneNumber: '4008206611' }).catch(() => {})
    return
  }
  Taro.showToast({ title: '已加入购物车', icon: 'none' })
}

function onSecondary() {
  if (isPending.value) {
    Taro.showModal({
      title: '取消订单',
      content: '确定取消该订单？已支付金额将原路退回。',
      confirmText: '取消订单',
      confirmColor: '#D92D20',
      cancelText: '再想想',
    })
      .then((res) => {
        if (res.confirm) Taro.showToast({ title: '订单已取消', icon: 'none' })
      })
      .catch(() => {})
    return
  }
  Taro.showToast({ title: '售后申请待接入', icon: 'none' })
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.detail {
  min-height: 100vh;
  background: var(--bg);
}

/* ---------- 导航 ---------- */
.nav {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--p-soft);
}

.nav__bar {
  display: flex;
  align-items: center;
  gap: r(4);
  padding: 0 r(8) 0 r(8);
}

.nav__back {
  width: r(32);
  height: r(32);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav__title {
  font-size: r(17);
  font-weight: 600;
  color: var(--n900);
}

/* ---------- 状态区 ---------- */
.status {
  background: var(--p-soft);
  padding: r(4) r(16) r(16);
}

.status__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: r(8);
}

.status__t {
  font-size: r(22);
  line-height: r(30);
  font-weight: 600;
  color: var(--n900);
}

.status__eta {
  flex-shrink: 0;
  height: r(22);
  padding: 0 r(8);
  border-radius: r(6);
  background: #ffffff;
  color: var(--p);
  font-size: r(11);
  font-weight: 500;
  display: flex;
  align-items: center;
}

.status__d {
  display: block;
  margin-top: r(6);
  font-size: r(13);
  color: var(--n700);
}

.steps {
  display: flex;
  gap: r(4);
  margin-top: r(14);
}

.steps__s {
  flex: 1;
  height: r(4);
  border-radius: r(2);
  background: #d8e4f2;

  &--on {
    background: var(--p);
  }
}

.steps__labels {
  display: flex;
  margin-top: r(6);

  text {
    flex: 1;
    font-size: r(11);
    color: var(--n400);

    &:nth-child(4) {
      text-align: right;
    }
  }

  .steps__lb--on {
    color: var(--n700);
  }
}

/* ---------- 卡片 ---------- */
.body {
  padding: r(12) r(16) 0;
}

.card {
  padding: r(16);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }
}

.card__hd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: r(8);
}

.card__t {
  font-size: r(15);
  font-weight: 600;
  color: var(--n900);
}

.card__sub {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n400);
}

.card__tag {
  flex-shrink: 0;
  height: r(22);
  padding: 0 r(6);
  border-radius: r(4);
  background: var(--acc-soft);
  color: var(--acc);
  font-size: r(11);
  display: flex;
  align-items: center;
}

/* ---------- 配送员 ---------- */
.courier {
  display: flex;
  align-items: center;
  gap: r(12);
}

.courier__av {
  width: r(40);
  height: r(40);
  border-radius: r(20);
  background: #fef3c7;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.courier__main {
  flex: 1;
  min-width: 0;
}

.courier__name {
  display: block;
  font-size: r(14);
  font-weight: 600;
  color: var(--n900);
}

.courier__info {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: var(--n500);
}

.courier__call {
  width: r(36);
  height: r(36);
  border-radius: r(18);
  background: var(--p-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &--tap {
    opacity: 0.7;
  }
}

/* ---------- 时间轴 ---------- */
.tl {
  position: relative;
  margin-top: r(14);
  padding-left: r(20);

  &::before {
    content: '';
    position: absolute;
    left: r(3);
    top: r(6);
    bottom: r(8);
    width: 2rpx;
    background: #e6ebf2;
  }
}

.tl__i {
  position: relative;
  padding-bottom: r(16);

  &:last-child {
    padding-bottom: 0;
  }
}

.tl__dot {
  position: absolute;
  left: r(-20);
  top: r(4);
  width: r(8);
  height: r(8);
  border-radius: r(4);
  background: #d8dfe9;
}

.tl__i--done .tl__dot {
  background: var(--p);
}

.tl__t {
  display: block;
  font-size: r(13);
  line-height: r(18);
  color: var(--n500);
}

.tl__i--done .tl__t {
  font-weight: 500;
  color: var(--n900);
}

.tl__d {
  display: block;
  margin-top: r(3);
  font-size: r(11);
  line-height: r(16);
  color: var(--n400);
}

/* ---------- 空桶核销 ---------- */
.barrel {
  display: flex;
  margin-top: r(16);
}

.barrel__i {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: r(4);
}

.barrel__n {
  font-size: r(18);
  line-height: r(25);
  font-weight: 600;
  color: var(--n900);
  font-variant-numeric: tabular-nums;

  &--blue {
    color: var(--p);
  }
}

.barrel__l {
  font-size: r(11);
  color: var(--n500);
}

.barrel__line {
  height: 1rpx;
  margin: r(14) 0 r(10);
  background: var(--line);
}

.barrel__note {
  display: block;
  font-size: r(12);
  line-height: 1.7;
  color: var(--n500);
}

/* ---------- 商品 ---------- */
.goods {
  display: flex;
  align-items: center;
  gap: r(10);
  margin-top: r(10);
}

.goods__ic {
  width: r(44);
  height: r(44);
  border-radius: r(12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.goods__main {
  flex: 1;
  min-width: 0;
}

.goods__n {
  display: block;
  font-size: r(13);
  color: var(--n900);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.goods__p {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: var(--n400);
}

.goods__sum {
  flex-shrink: 0;
  font-size: r(13);
  font-weight: 600;
  color: var(--n900);
  font-variant-numeric: tabular-nums;
}

.sums {
  margin-top: r(12);
  padding-top: r(12);
  border-top: 1rpx dashed #e2e8f0;
}

.sums__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(2) 0;
}

.sums__k {
  font-size: r(12);
  color: var(--n500);
}

.sums__v {
  font-size: r(12);
  color: var(--n700);

  &--cut {
    color: #d92d20;
  }
}

.total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: r(8);
}

.total__k {
  font-size: r(12);
  color: var(--n500);
}

.total__v {
  font-size: r(17);
  font-weight: 600;
  color: var(--p);
}

.meta {
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1rpx solid var(--line);
}

.meta__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: r(12);
  padding: r(4) 0;
}

.meta__k {
  flex-shrink: 0;
  font-size: r(12);
  color: var(--n500);
}

.meta__v {
  flex: 1;
  min-width: 0;
  text-align: right;
  font-size: r(12);
  color: var(--n700);

  &--code {
    font-weight: 600;
    letter-spacing: r(1);
    color: var(--p);
  }
}

.safe-pad {
  height: r(120);
  margin-bottom: constant(safe-area-inset-bottom);
  margin-bottom: env(safe-area-inset-bottom);
}

/* ---------- 底部操作 ---------- */
.bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  background: #ffffff;
  border-top: 1rpx solid var(--line);
  /* 安全区由外层承担，内层只管按钮，避免 calc 里混 rpx */
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

.bar__inner {
  display: flex;
  gap: r(10);
  padding: r(10) r(16);
}

.bar__btn {
  flex: 1;
  height: r(46);
  border-radius: r(23);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(15);
  font-weight: 500;

  &--ghost {
    background: #ffffff;
    border: 1rpx solid #d9dfe8;
    color: var(--n700);
  }

  &--primary {
    background: var(--p);
    color: #ffffff;
  }

  &--tap {
    opacity: 0.85;
  }
}
</style>
