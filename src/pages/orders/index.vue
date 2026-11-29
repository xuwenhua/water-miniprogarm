<template>
  <view class="orders">
    <view class="hd" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="hd__bar" :style="'height:' + navBarHeight + 'px'">
        <text class="hd__title">我的订单</text>
      </view>
      <scroll-view class="tabs" :scroll-x="true" :show-scrollbar="false">
        <view
          v-for="f in FILTERS"
          :key="f.key"
          class="tab"
          :class="{ 'tab--on': filter === f.key }"
          hover-class="tab--tap"
          :hover-stay-time="60"
          @tap="filter = f.key"
        >
          <text>{{ f.name }}</text>
        </view>
      </scroll-view>
    </view>

    <view class="list">
      <view class="list__inner">
        <view v-if="!visibleOrders.length" class="empty">
          <view class="empty__ic">
            <AppIcon name="list" :size="36" color="#1677FF" :stroke="1.9" />
          </view>
          <text class="empty__t">{{ emptyText[0] }}</text>
          <text class="empty__d">{{ emptyText[1] }}</text>
          <view class="empty__btn" hover-class="empty__btn--tap" @tap="goHome">
            <text>去下单</text>
          </view>
        </view>

        <view
          v-for="o in visibleOrders"
          :key="o.id"
          class="ocard"
          hover-class="ocard--tap"
          @tap="goDetail(o)"
        >
          <view class="ocard__top">
            <view class="ocard__no">
              <AppIcon name="doc" :size="13" color="#94A3B8" :stroke="1.7" />
              <text class="ocard__no-k">订单号</text>
              <text class="ocard__no-v">{{ o.id }}</text>
            </view>
            <text class="ost" :class="'ost--' + o.st">{{ o.stName }}</text>
          </view>

          <view class="ocard__goods">
            <view class="gthumb" :style="'background:' + tone(o.items[0].tone).bg">
              <AppIcon
                :name="o.items[0].icon"
                :size="32"
                :color="tone(o.items[0].tone).color"
                :stroke="2"
              />
            </view>
            <view class="ocard__ginfo">
              <text class="gname">{{ summaryOf(o) }}</text>
              <view class="gmeta">
                <view class="mtag" :class="'mtag--' + o.mode">
                  <AppIcon
                    :name="o.mode === 'pickup' ? 'store' : 'truck'"
                    :size="12"
                    :color="o.mode === 'pickup' ? '#C2410C' : '#1677FF'"
                    :stroke="1.8"
                  />
                  <text>{{ o.modeName }}</text>
                </view>
                <text class="gqty">共 {{ totalQty(o) }} 件</text>
              </view>
            </view>
            <view class="ocard__pay">
              <text class="ocard__pay-k">实付</text>
              <text class="ocard__pay-v">¥{{ o.pay.toFixed(2) }}</text>
            </view>
          </view>

          <view class="ocard__desc">
            <AppIcon
              :name="o.mode === 'pickup' ? 'store' : 'truck'"
              :size="13"
              color="#94A3B8"
              :stroke="1.8"
            />
            <text class="ocard__desc-t">{{ o.desc }}</text>
          </view>

          <view v-if="o.ticketUsed" class="ocard__ticket">
            <AppIcon name="ticket" :size="13" color="#B45309" :stroke="1.7" />
            <text class="ocard__ticket-t">水票核销 {{ o.ticketUsed }} 桶 · {{ o.ticketName }}</text>
          </view>

          <view v-if="o.mode === 'pickup'" class="ocard__pickup">
            <AppIcon name="pin" :size="12" color="#C2410C" :stroke="1.8" />
            <text class="ocard__pickup-a">{{ o.addr }}</text>
            <text v-if="o.pickupCode" class="ocard__pickup-c">
              取件码 <text class="ocard__pickup-code">{{ o.pickupCode }}</text>
            </text>
          </view>

          <view class="ocard__info">
            <view class="iline">
              <AppIcon name="store" :size="13" color="#1677FF" :stroke="1.8" />
              <text class="ik">服务网点</text>
              <text class="iv iv--strong">{{ o.station }}</text>
            </view>
            <view class="iline">
              <AppIcon name="pin" :size="13" color="#1677FF" :stroke="1.8" />
              <text class="iv">{{ o.comm }}</text>
            </view>
            <view class="itime">
              <AppIcon name="clock" :size="12" color="#94A3B8" :stroke="1.8" />
              <text>下单 {{ o.time }}</text>
            </view>
          </view>

          <view v-if="actionsOf(o).length" class="ocard__ops">
            <view
              v-for="a in actionsOf(o)"
              :key="a.key"
              class="op"
              :class="{ 'op--primary': a.primary }"
              hover-class="op--tap"
              @tap.stop="onAction(a.key, o)"
            >
              <text>{{ a.label }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <TabBar active="orders" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'
import { getNavLayout } from '../../utils/layout'
import { ORDERS, summaryOf, tone, totalQty, type Order, type St } from '../../mock/orders'

const { statusBarHeight, navBarHeight } = getNavLayout()

const FILTERS: Array<{ key: string; name: string }> = [
  { key: 'all', name: '全部' },
  { key: 'unpaid', name: '待支付' },
  { key: 'pending', name: '待接单' },
  { key: 'delivering', name: '配送中' },
  { key: 'pickup', name: '待自取' },
  { key: 'done', name: '已完成' },
  { key: 'aftersale', name: '待评价/售后' },
]

const router = useRouter()
/** 从「我的 → 我的订单」带状态进来时，直接定位到对应筛选 */
const filter = ref(
  FILTERS.some((f) => f.key === router.params?.st) ? String(router.params.st) : 'all',
)

/** 本地副本：取消订单后就地改状态，不用重新拉数据 */
const list = ref<Order[]>(ORDERS.map((o) => ({ ...o })))

/** 下单后写入本地的新订单，进入列表时合并进来 */
useDidShow(() => {
  const saved = Taro.getStorageSync('qq_orders') || []
  if (!saved.length) return
  const extraIds = saved.map((o: Order) => o.id)
  list.value = [...saved, ...list.value.filter((o) => !extraIds.includes(o.id))]
})

/** 空态按当前筛选给不同说明，避免「点了待支付进去看到叫一桶水」的错位感 */
const EMPTY_TEXT: Record<string, [string, string]> = {
  all: ['暂无订单', '叫一桶好水，最快 30 分钟送到家'],
  unpaid: ['暂无待支付订单', '下单后未完成付款的订单会出现在这里'],
  pending: ['暂无待接单订单', '已支付、等待网点接单的订单会出现在这里'],
  delivering: ['暂无配送中的订单', '配送员接单后可查看实时进度'],
  pickup: ['暂无待自取的订单', '到店自取的订单备货完成后会展取件码'],
  done: ['暂无已完成的订单', '完成的订单支持一键复购'],
  aftersale: ['暂无待评价订单', '签收后可评价本次配送服务'],
}

const emptyText = computed(() => EMPTY_TEXT[filter.value] || EMPTY_TEXT.all)

const visibleOrders = computed(() =>
  list.value.filter((o) => filter.value === 'all' || o.st === filter.value),
)

const ACTIONS: Record<string, { label: string; primary?: boolean }> = {
  progress: { label: '查看进度', primary: true },
  urge: { label: '催单' },
  service: { label: '联系客服' },
  cancel: { label: '取消订单' },
  review: { label: '评价', primary: true },
  again: { label: '再来一单', primary: true },
}

function actionsOf(o: Order): Array<{ key: string; label: string; primary?: boolean }> {
  const map: Record<St, string[]> = {
    pending: ['progress', 'urge', 'cancel'],
    delivering: ['progress', 'urge', 'cancel', 'service'],
    pickup: ['progress', 'service'],
    aftersale: ['review', 'again'],
    done: ['again'],
    cancelled: [],
  }
  return (map[o.st] || []).map((k) => ({ key: k, ...ACTIONS[k] }))
}

function goDetail(o: Order) {
  Taro.navigateTo({ url: `/pages/order-detail/index?id=${o.id}` })
}

function onAction(key: string, o: Order) {
  if (key === 'progress') {
    goDetail(o)
    return
  }
  if (key === 'service') {
    Taro.makePhoneCall({ phoneNumber: '4008206611' }).catch(() => {})
    return
  }
  if (key === 'cancel') {
    confirmCancel(o)
    return
  }
  const text: Record<string, string> = {
    urge: '已提醒商家尽快配送',
    review: '评价功能待接入',
    again: '已加入购物车',
  }
  Taro.showToast({ title: text[key] || '功能待接入', icon: 'none' })
}

function confirmCancel(o: Order) {
  const inProgress = o.st === 'delivering' || o.st === 'pickup'
  Taro.showModal({
    title: '取消订单',
    content: inProgress
      ? '订单已进入配送流转，取消后已支付金额将在 1-3 个工作日内原路退回，可能产生已发生的配送费用。'
      : '确定取消该订单？已支付金额将原路退回。',
    confirmText: '确认取消',
    confirmColor: '#D92D20',
    cancelText: '再想想',
  })
    .then((res) => {
      if (!res.confirm) return
      const target = list.value.find((x) => x.id === o.id)
      if (target) {
        target.st = 'cancelled'
        target.stName = '已取消'
        target.desc = '订单已取消，退款将原路退回'
        target.courier = undefined
        target.eta = undefined
      }
      Taro.showToast({ title: '订单已取消', icon: 'none' })
    })
    .catch(() => {})
}

function goHome() {
  Taro.reLaunch({ url: '/pages/index/index' })
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.orders {
  min-height: 100vh;
  background: var(--bg);
}

.hd {
  position: sticky;
  top: 0;
  z-index: 10;
  background: linear-gradient(90deg, #3d8bff, #1677ff);
  color: #ffffff;
  box-shadow: 0 r(2) r(8) rgba(11, 76, 176, 0.16);
}

.hd__bar {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: r(95);
  padding-right: r(95);
}

.hd__title {
  font-size: r(17);
  font-weight: 600;
  color: #ffffff;
}

.tabs {
  width: 100%;
  white-space: nowrap;
  padding: r(2) r(12) r(10);
  box-sizing: border-box;
}

.tab {
  display: inline-block;
  height: r(28);
  line-height: r(28);
  padding: 0 r(12);
  margin-right: r(6);
  border-radius: r(14);
  background: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.86);
  font-size: r(12);
  vertical-align: top;
  white-space: nowrap;

  &--on {
    background: #ffffff;
    color: #1677ff;
    font-weight: 600;
  }

  &--tap {
    opacity: 0.8;
  }
}

.list__inner {
  padding: r(12) r(12) r(180);
}

.ocard {
  padding: r(14);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }

  &--tap {
    opacity: 0.92;
  }
}

.ocard__top {
  display: flex;
  align-items: center;
  gap: r(8);
  padding-bottom: r(10);
  border-bottom: 1rpx solid var(--line);
}

.ocard__no {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: r(4);
}

.ocard__no-k {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n500);
}

.ocard__no-v {
  flex: 1;
  min-width: 0;
  font-size: r(11);
  font-weight: 600;
  color: var(--n900);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ost {
  flex-shrink: 0;
  height: r(20);
  padding: 0 r(8);
  border-radius: r(10);
  border: 1rpx solid transparent;
  font-size: r(11);
  display: flex;
  align-items: center;

  &--delivering {
    background: #e8f3ff;
    color: #0369a1;
    border-color: #cfe6ff;
  }

  &--pending {
    background: #fef6e7;
    color: #b45309;
    border-color: #fbe2b7;
  }

  &--pickup {
    background: #eef0fe;
    color: #4338ca;
    border-color: #dde0fd;
  }

  &--aftersale {
    background: #e9f6ee;
    color: #15803d;
    border-color: #cdebda;
  }

  &--done {
    background: #f1f5f9;
    color: #64748b;
    border-color: #e2e8f0;
  }

  &--cancelled {
    background: #f8fafc;
    color: #94a3b8;
    border-color: #e8edf3;
  }
}

.ocard__goods {
  display: flex;
  gap: r(10);
  margin-top: r(12);
}

.gthumb {
  width: r(56);
  height: r(56);
  border-radius: r(12);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ocard__ginfo {
  flex: 1;
  min-width: 0;
}

.gname {
  font-size: r(13);
  line-height: r(18);
  color: var(--n900);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.gmeta {
  display: flex;
  align-items: center;
  gap: r(8);
  margin-top: r(6);
}

.mtag {
  flex-shrink: 0;
  height: r(20);
  padding: 0 r(7);
  border-radius: r(10);
  border: 1rpx solid transparent;
  display: flex;
  align-items: center;
  gap: r(3);
  font-size: r(10);
  font-weight: 500;

  &--delivery {
    background: #eaf3ff;
    color: #1677ff;
    border-color: #cfe6ff;
  }

  &--pickup {
    background: #fff4ec;
    color: #c2410c;
    border-color: #fbd9c0;
  }
}

.gqty {
  font-size: r(10);
  color: var(--n400);
}

.ocard__pay {
  flex-shrink: 0;
  text-align: right;
}

.ocard__pay-k {
  display: block;
  font-size: r(10);
  color: var(--n400);
}

.ocard__pay-v {
  display: block;
  margin-top: r(3);
  font-size: r(15);
  font-weight: 600;
  color: #1677ff;
  font-variant-numeric: tabular-nums;
}

.ocard__desc {
  display: flex;
  align-items: center;
  gap: r(4);
  margin-top: r(10);
}

.ocard__desc-t {
  flex: 1;
  min-width: 0;
  font-size: r(10);
  color: var(--n400);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ocard__ticket {
  display: flex;
  align-items: center;
  gap: r(4);
  margin-top: r(8);
  padding: r(6) r(10);
  border-radius: r(12);
  background: #fffbeb;
  border: 1rpx solid #fde9b8;
}

.ocard__ticket-t {
  flex: 1;
  min-width: 0;
  font-size: r(10);
  color: #b45309;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ocard__pickup {
  display: flex;
  align-items: center;
  gap: r(4);
  margin-top: r(8);
  padding: r(6) r(10);
  border-radius: r(12);
  background: #fff7f0;
  border: 1rpx solid #fbd9c0;
}

.ocard__pickup-a {
  flex: 1;
  min-width: 0;
  font-size: r(10);
  color: #c2410c;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ocard__pickup-c {
  flex-shrink: 0;
  font-size: r(10);
  color: #c2410c;
}

.ocard__pickup-code {
  font-size: r(12);
  font-weight: 600;
  letter-spacing: r(1);
}

.ocard__info {
  margin-top: r(10);
  padding: r(8) r(10);
  border-radius: r(12);
  background: #f8fafc;
  border: 1rpx solid #eef2f7;
}

.iline {
  display: flex;
  align-items: center;
  gap: r(4);
  padding: r(2) 0;
}

.ik {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n400);
}

.iv {
  flex: 1;
  min-width: 0;
  font-size: r(11);
  color: var(--n500);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  &--strong {
    font-weight: 500;
    color: var(--n700);
  }
}

.itime {
  display: flex;
  align-items: center;
  gap: r(4);
  padding-top: r(2);
  font-size: r(10);
  color: var(--n400);
}

.ocard__ops {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: r(8);
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1rpx solid var(--line);
}

.op {
  height: r(30);
  padding: 0 r(12);
  border-radius: r(15);
  border: 1rpx solid var(--line);
  background: #ffffff;
  color: var(--n700);
  font-size: r(12);
  display: flex;
  align-items: center;

  &--primary {
    border-color: var(--p);
    background: var(--p);
    color: #ffffff;
    font-weight: 500;
  }

  &--tap {
    opacity: 0.75;
  }
}

.empty {
  margin-top: r(40);
  padding: r(32) r(16);
  background: #ffffff;
  border-radius: r(16);
  text-align: center;
}

.empty__ic {
  width: r(64);
  height: r(64);
  margin: 0 auto;
  border-radius: r(32);
  background: #eaf3ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty__t {
  display: block;
  margin-top: r(12);
  font-size: r(14);
  font-weight: 600;
  color: var(--n700);
}

.empty__d {
  display: block;
  margin-top: r(4);
  font-size: r(11);
  color: var(--n400);
}

.empty__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: r(36);
  margin-top: r(16);
  padding: 0 r(20);
  border-radius: r(18);
  background: var(--p);
  color: #ffffff;
  font-size: r(13);
  font-weight: 500;

  &--tap {
    opacity: 0.85;
  }
}
</style>
