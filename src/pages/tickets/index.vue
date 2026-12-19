<template>
  <view class="page">
    <NavBar title="我的水票" />

    <view class="body">
      <view v-if="loading" class="state">
        <text class="state__t">加载中…</text>
      </view>

      <view v-else-if="error" class="state">
        <text class="state__t">{{ error }}</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="refresh">
          <text>重试</text>
        </view>
      </view>

      <template v-else>
      <view class="sum">
        <view class="sum__main">
          <text class="sum__k">{{ batchTotal }} 个批次 · 水票账户</text>
          <view class="sum__row">
            <text class="sum__v num">{{ availableTimes }}</text>
            <text class="sum__u">张可用</text>
          </view>
          <text class="sum__sub">最近到期 {{ nearest }}</text>
        </view>
      </view>

      <view class="lhead">
        <text class="lhead__t">水票列表</text>
        <view class="lhead__more" hover-class="lhead__more--tap" @tap="openLog">
          <text>全部使用明细</text>
          <AppIcon name="chev" :size="13" color="#64748B" :stroke="1.9" />
        </view>
      </view>

      <view v-for="b in batches" :key="b.id" class="tk">
        <view class="tk__hd">
          <text class="tk__name">{{ b.name }}</text>
          <text class="tg" :class="'tg--' + status(b).key">{{ status(b).name }}</text>
        </view>
        <text class="tk__scope">{{ b.scope }}</text>

        <view class="tk__bar">
          <view class="tk__bar-fill" :class="{ 'tk__bar-fill--warn': status(b).key === 'soon' }" :style="'width:' + pct(b) + '%'" />
        </view>
        <view class="tk__qty">
          <text class="tk__qty-v num">余 {{ b.remain }} 张</text>
          <text class="tk__qty-t num">共 {{ b.total }} 张</text>
        </view>

        <view class="tk__foot">
          <text class="tk__exp" :class="{ 'tk__exp--warn': status(b).key === 'soon' }">
            {{ status(b).key === 'soon' ? `仅剩 ${daysLeft(b.expire)} 天` : `到期 ${b.expire}` }}
          </text>
          <view class="tk__log" hover-class="tk__log--tap" @tap="openLog(b)">
            <text>使用明细</text>
            <AppIcon name="chev" :size="12" color="#64748B" :stroke="1.9" />
          </view>
        </view>
      </view>

      <view v-if="!batches.length" class="state">
        <text class="state__t">还没有水票</text>
        <text class="state__d">下单时选择水票抵扣，核销记录会出现在这里</text>
      </view>

      <view class="tips">
        <text class="tips__i">· 水票绑定商品，下单时自动按批次核销，先到期先使用</text>
        <text class="tips__i">· 水票不可提现、不可转赠，过期后作废</text>
      </view>
      </template>
    </view>

    <!-- 使用明细：无遮罩，底部上滑，与站内其他弹层一致 -->
    <view v-if="showLog" class="sheet">
      <view class="sheet__hd">
        <text class="sheet__t">水票明细</text>
        <view class="sheet__close" hover-class="sheet__close--tap" @tap="showLog = false">
          <AppIcon name="close" :size="17" color="#94A3B8" :stroke="1.9" />
        </view>
      </view>
      <text class="sheet__sub">{{ sheetSub }}</text>

      <view class="stats">
        <view class="stats__i">
          <text class="stats__k">购买（次）</text>
          <text class="stats__v num">{{ bought }}</text>
        </view>
        <view class="stats__i">
          <text class="stats__k">使用（次）</text>
          <text class="stats__v num">{{ used }}</text>
        </view>
        <view class="stats__i">
          <text class="stats__k">退票（次）</text>
          <text class="stats__v num">{{ refunded }}</text>
        </view>
      </view>

      <scroll-view class="sheet__body" :scroll-y="true" :show-scrollbar="false">
        <view class="sheet__inner">
          <view v-for="l in visibleLogs" :key="l.id" class="log">
            <view class="log__ic" :class="'log__ic--' + l.kind">
              <AppIcon :name="LOG_ICON[l.kind]" :size="18" :color="LOG_COLOR[l.kind]" :stroke="1.7" />
            </view>

            <view class="log__main">
              <view class="log__hd">
                <text class="log__act">{{ l.action }}</text>
                <text class="log__desc">{{ l.desc }}</text>
              </view>
              <text class="log__name">{{ l.batchName }} · {{ l.time }}</text>
              <text class="log__meta num">
                次数 {{ l.from }} → {{ l.to }}{{ l.order ? ' · 订单 ' + l.order : '' }}
              </text>
            </view>

            <text class="log__qty" :class="l.qty > 0 ? 'log__qty--in' : 'log__qty--out'">
              {{ l.qty > 0 ? '+' : '' }}{{ l.qty }}
            </text>
          </view>
          <text v-if="visibleLogs.length" class="sheet__end">没有更多记录了</text>
          <text v-else class="sheet__end">暂无使用记录</text>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'
import { daysLeft, expired, type TicketBatch, type TicketLog } from '../../mock/account'
import { loadTicketLogs, loadTickets } from '../../services/tickets'
import { requireSession } from '../../services/auth'

/** 明细行图标：使用=核销循环、购买=购物车、赠送=礼物、退票=退回 */
const LOG_ICON = { use: 'recycle', buy: 'cart', gift: 'gift', refund: 'back' } as const
const LOG_COLOR = { use: '#D92D20', buy: '#15803D', gift: '#15803D', refund: '#64748B' } as const

const batches = ref<TicketBatch[]>([])
/** 可用总次数（服务端口径：仅可用批次） */
const availableTimes = ref(0)
const batchTotal = ref(0)
const nearest = ref('')
const loading = ref(true)
const error = ref('')

let refreshing = false
async function refresh() {
  if (refreshing) return
  refreshing = true
  loading.value = true
  error.value = ''
  try {
    const ok = await requireSession()
    if (!ok) {
      error.value = '请先登录后查看水票'
      return
    }
    const data = await loadTickets()
    if (!data) {
      error.value = '水票加载失败'
      return
    }
    batches.value = data.batches
    availableTimes.value = data.availableTimes
    batchTotal.value = data.batchCount
    nearest.value = data.nearestExpire || '无可用批次'
  } finally {
    refreshing = false
    loading.value = false
  }
}

// 下单核销水票后返回本页，数字要跟着变；首次进入也主动拉一次（H5 的 didShow 时机不稳）
useDidShow(refresh)
refresh()

const showLog = ref(false)
const pickedId = ref<string | null>(null)

type StatusKey = 'ok' | 'soon' | 'expired' | 'used'

/** 服务端状态描述与页面标签的对应；接口状态优先，本地兜底再按剩余/有效期推算 */
const STATE_KEY: Record<string, StatusKey> = {
  已用完: 'used',
  已过期: 'expired',
  已退款: 'used',
  商家清空: 'used',
  购买中: 'used',
}

function status(b: TicketBatch): { key: StatusKey; name: string } {
  const left = b.expire ? daysLeft(b.expire) : 9999
  const isExpired = Boolean(b.expire) && expired(b.expire)
  if (b.available && !isExpired && b.remain > 0) {
    return left <= 30 ? { key: 'soon', name: '即将过期' } : { key: 'ok', name: '可用' }
  }
  if (b.stateDesc && STATE_KEY[b.stateDesc]) {
    return { key: STATE_KEY[b.stateDesc], name: b.stateDesc }
  }
  if (b.remain <= 0) return { key: 'used', name: '已用完' }
  if (isExpired) return { key: 'expired', name: '已过期' }
  if (left <= 30) return { key: 'soon', name: '即将过期' }
  return { key: 'ok', name: '可用' }
}

const pct = (b: TicketBatch) => (b.total > 0 ? Math.round((b.remain / b.total) * 100) : 0)

/* ---------------- 使用明细 ---------------- */
const logs = ref<TicketLog[]>([])
const stats = ref({ purchase: 0, used: 0, refund: 0 })
const apiSub = ref('')

const visibleLogs = computed(() => [...logs.value].sort((a, b) => b.time.localeCompare(a.time)))

const sheetSub = computed(() => {
  if (apiSub.value) return apiSub.value
  const b = batches.value.find((x) => x.id === pickedId.value)
  if (b) return `${b.name} · 可用 ${b.remain} 次`
  return `共 ${batchTotal.value} 个批次 · 可用 ${availableTimes.value} 次`
})

const bought = computed(() => stats.value.purchase)
const used = computed(() => stats.value.used)
const refunded = computed(() => stats.value.refund)

/** 后端没有水票套餐和购买接口，所以本页不再放「续购水票」入口 */

async function openLog(b?: TicketBatch) {
  pickedId.value = b ? b.id : null
  apiSub.value = ''
  logs.value = []
  showLog.value = true
  Taro.showLoading({ title: '加载明细', mask: false })
  try {
    const r = await loadTicketLogs(b?.id)
    if (!r) {
      showLog.value = false
      Taro.showToast({ title: '明细加载失败', icon: 'none' })
      return
    }
    logs.value = r.logs
    stats.value = { purchase: r.purchaseTimes, used: r.usedTimes, refund: r.refundTimes }
    // 接口给的副标题带「可用 N 次」，比本地拼的准
    apiSub.value = r.sub
  } finally {
    Taro.hideLoading()
  }
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.page {
  min-height: 100vh;
  background: var(--bg);
}

.body {
  padding: r(12) r(16) r(24);
}

/* 汇总卡：主色实色，不叠渐变 */
.sum {
  display: flex;
  align-items: center;
  gap: r(12);
  padding: r(16);
  border-radius: r(16);
  background: var(--p);
  color: #ffffff;
  box-shadow: 0 r(6) r(16) r(-6) rgba(15, 98, 214, 0.4);

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__k {
    display: block;
    font-size: r(11);
    color: rgba(255, 255, 255, 0.82);
  }

  &__row {
    display: flex;
    align-items: baseline;
    gap: r(6);
    margin-top: r(2);
  }

  &__v {
    font-size: r(30);
    line-height: 1.2;
    font-weight: 600;
  }

  &__u {
    font-size: r(13);
    color: rgba(255, 255, 255, 0.9);
  }

  &__sub {
    display: block;
    margin-top: r(4);
    font-size: r(11);
    color: rgba(255, 255, 255, 0.82);
  }
}

.lhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: r(16) r(2) r(10);

  &__t {
    font-size: r(14);
    font-weight: 600;
    color: var(--n900);
  }

  &__more {
    display: flex;
    align-items: center;
    gap: r(1);
    font-size: r(11);
    color: var(--n500);

    &--tap {
      opacity: 0.6;
    }
  }
}

.tk {
  padding: r(14);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }

  &__hd {
    display: flex;
    align-items: center;
    gap: r(8);
  }

  &__name {
    flex: 1;
    min-width: 0;
    font-size: r(14);
    font-weight: 500;
    color: var(--n900);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__scope {
    display: block;
    margin-top: r(4);
    font-size: r(11);
    color: var(--n400);
  }

  &__bar {
    height: r(6);
    margin-top: r(12);
    border-radius: r(3);
    background: #eaf0f8;
    overflow: hidden;
  }

  &__bar-fill {
    height: 100%;
    border-radius: r(3);
    background: var(--p);

    &--warn {
      background: #d97706;
    }
  }

  &__qty {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-top: r(7);
  }

  &__qty-v {
    font-size: r(12);
    font-weight: 600;
    color: var(--n900);
  }

  &__qty-t {
    font-size: r(11);
    color: var(--n400);
  }

  &__foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: r(10);
    padding-top: r(10);
    border-top: 1rpx solid var(--line);
  }

  &__exp {
    font-size: r(11);
    color: var(--n500);

    &--warn {
      color: #b45309;
      font-weight: 500;
    }
  }

  &__log {
    display: flex;
    align-items: center;
    gap: r(1);
    font-size: r(11);
    color: var(--n500);

    &--tap {
      opacity: 0.6;
    }
  }
}

/* 状态标签：颜色只做辅助，主靠文字 */
.tg {
  flex: none;
  height: r(20);
  padding: 0 r(6);
  border-radius: r(4);
  font-size: r(11);
  font-weight: 500;
  display: flex;
  align-items: center;

  &--ok {
    background: #e9f6ee;
    color: #15803d;
  }

  &--soon {
    background: #fdf3e4;
    color: #b45309;
  }

  &--expired {
    background: #fdecea;
    color: #d92d20;
  }

  &--used {
    background: var(--bg);
    color: var(--n500);
  }
}

.renew {
  height: r(56);
  margin-top: r(12);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: r(7);

  &--tap {
    background: var(--p-soft);
  }

  /* 圆圈加号用边框画，避免小尺寸 SVG 被光栅化后糊成一点 */
  &__ic {
    width: r(21);
    height: r(21);
    border: 2rpx solid var(--p);
    border-radius: r(11);
    position: relative;
    flex: none;

    &::before,
    &::after {
      content: '';
      position: absolute;
      background: var(--p);
    }

    &::before {
      left: 50%;
      top: 26%;
      bottom: 26%;
      width: 2rpx;
      transform: translateX(-50%);
    }

    &::after {
      top: 50%;
      left: 26%;
      right: 26%;
      height: 2rpx;
      transform: translateY(-50%);
    }
  }

  &__t {
    font-size: r(15);
    font-weight: 500;
    color: var(--p);
  }
}

.tips {
  margin-top: r(14);
  padding: 0 r(2);

  &__i {
    display: block;
    font-size: r(11);
    line-height: 1.8;
    color: var(--n400);
  }
}

/* 明细弹层 */
.sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-8) r(32) rgba(15, 23, 42, 0.16);
  display: flex;
  flex-direction: column;
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__hd {
    position: relative;
    flex: none;
    height: r(48);
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1rpx solid var(--line);
  }

  &__t {
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__close {
    position: absolute;
    right: r(12);
    top: 50%;
    transform: translateY(-50%);
    width: r(28);
    height: r(28);
    border-radius: r(14);
    background: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #e2e8f0;
    }
  }

  &__sub {
    display: block;
    flex: none;
    padding: r(10) r(16) 0;
    font-size: r(11);
    color: var(--n400);
  }

  /* 固定高度：小程序里 scroll-view 必须有确定高度才会滚动 */
  &__body {
    height: 62vh;
  }

  &__inner {
    padding: r(6) r(16) r(16);
  }

  &__end {
    display: block;
    padding: r(14) 0 r(4);
    text-align: center;
    font-size: r(11);
    color: var(--n400);
  }
}

.stats {
  flex: none;
  display: flex;
  gap: r(8);
  padding: r(12) r(16) 0;

  &__i {
    flex: 1;
    padding: r(9) r(4);
    border-radius: r(10);
    background: #f5f7fa;
    text-align: center;
  }

  &__k {
    display: block;
    font-size: r(11);
    color: var(--n500);
  }

  &__v {
    display: block;
    margin-top: r(2);
    font-size: r(18);
    line-height: 1.3;
    font-weight: 600;
    color: var(--n900);
  }
}

.log {
  display: flex;
  align-items: flex-start;
  gap: r(10);
  padding: r(13) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: 0;
  }

  /* 类型图标：只做分类提示，颜色区分使用/入库 */
  &__ic {
    width: r(32);
    height: r(32);
    margin-top: r(1);
    border-radius: r(10);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;

    &--use {
      background: #fdecea;
    }

    &--buy,
    &--gift {
      background: #e9f6ee;
    }

    &--refund {
      background: var(--bg);
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__hd {
    display: flex;
    align-items: baseline;
    gap: r(6);
  }

  &__act {
    flex: none;
    font-size: r(14);
    font-weight: 600;
    color: var(--n900);
  }

  &__desc {
    flex: 1;
    min-width: 0;
    font-size: r(13);
    color: var(--n700);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__name,
  &__meta {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--n400);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__qty {
    flex: none;
    padding-top: r(1);
    font-size: r(15);
    font-weight: 600;

    &--in {
      color: #15803d;
    }

    &--out {
      color: #d92d20;
    }
  }
}
</style>

<style lang="scss">
@use '../../styles/var.scss' as *;

/* 加载 / 失败 / 空态 */
.state {
  padding: r(56) r(16) r(24);
  text-align: center;

  &__t {
    display: block;
    font-size: r(14);
    font-weight: 600;
    color: var(--n700);
  }

  &__d {
    display: block;
    margin-top: r(4);
    font-size: r(12);
    color: var(--n400);
  }

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: r(34);
    margin-top: r(14);
    padding: 0 r(22);
    border-radius: r(17);
    border: 1rpx solid #c7dbfb;
    font-size: r(13);
    font-weight: 500;
    color: var(--p);

    &--tap {
      background: var(--p-soft);
    }
  }
}
</style>
