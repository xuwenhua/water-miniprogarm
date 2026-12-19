<template>
  <view class="page">
    <NavBar title="储值余额" />

    <view class="body">
      <!-- 未登录：requireSession 返回 false 时不发任何业务请求 -->
      <view v-if="needLogin" class="state">
        <text class="state__t">请先登录</text>
        <text class="state__d">登录后即可查看储值余额与充值活动</text>
      </view>

      <!-- 账户是整页的主数据：加载中 / 失败都整页给状态，不留半张卡 -->
      <view v-else-if="accState === 'loading'" class="state">
        <text class="state__t">加载中…</text>
        <text class="state__d">正在获取账户与充值活动</text>
      </view>

      <view v-else-if="accState === 'error'" class="state">
        <text class="state__t">账户加载失败</text>
        <text class="state__d">网络或服务异常，请稍后重试</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="load">
          <text>重试</text>
        </view>
      </view>

      <template v-else>
        <view class="card bal">
          <text class="bal__k">储值余额（元）</text>
          <!-- 余额取商户总账户汇总 totalAccount*；余额支付实际扣的是网点账户 -->
          <text class="bal__v num">{{ money(acc.totalAccountAmountBalance) }}</text>
          <text class="bal__sub">
            本金 ¥{{ money(acc.totalAccountRechargeBalance) }} + 赠送 ¥{{ money(acc.totalAccountGiftBalance) }}
          </text>
          <!-- 网点账户与总账户不一致时（多网点有余额）才提示，避免用户以为全部余额都能用 -->
          <text v-if="pointDiffers" class="bal__point">
            当前网点可用 ¥{{ money(acc.pointAccountAmountBalance) }}
          </text>
          <view class="bal__line" />
          <text class="bal__note">赠送金额不可提现、不可开票；退款优先退回赠送部分</text>
        </view>

        <view class="card">
          <view class="sec">
            <text class="sec__t">充值活动</text>
            <text class="sec__d">充得多送得多，赠送金额与赠桶以档位为准</text>
          </view>

          <!-- 档位接口失败：只让这一块报错，余额照常显示 -->
          <view v-if="cfgState === 'error'" class="sub">
            <text class="sub__t">充值活动加载失败</text>
            <view class="sub__link" hover-class="sub__link--tap" @tap="load"><text>重试</text></view>
          </view>

          <!-- 联调环境档位返回空数组：必须有空态，不能崩 -->
          <view v-else-if="!configs.length" class="sub">
            <text class="sub__t">暂无充值活动</text>
            <text class="sub__d">当前网点暂未配置充值档位，请稍后再来</text>
          </view>

          <template v-else>
            <view class="plans">
              <view
                v-for="c in configs"
                :key="c.id"
                class="plan"
                :class="{ 'plan--on': pickedId === c.id }"
                hover-class="plan--tap"
                :hover-stay-time="60"
                @tap="pickedId = c.id"
              >
                <text v-if="c.label" class="plan__hot">{{ c.label }}</text>
                <text class="plan__amt num">¥{{ money(c.rechargeAmount) }}</text>
                <text v-if="giftText(c)" class="plan__bonus">{{ giftText(c) }}</text>
              </view>
            </view>

            <view class="payway">
              <AppIcon name="wechat" :size="20" color="#07C160" :stroke="1.6" />
              <text class="payway__t">微信支付</text>
              <text class="payway__v num">{{ picked ? `¥${money(picked.rechargeAmount)}` : '--' }}</text>
            </view>

            <view
              class="btn"
              :class="{ 'btn--off': !picked || paying }"
              hover-class="btn--tap"
              @tap="onRecharge"
            >
              <text>{{ paying ? '正在发起支付…' : '立即充值' }}</text>
            </view>
          </template>
        </view>

        <view class="card">
          <text class="sec__t">充值记录</text>

          <view v-if="recState === 'error'" class="sub">
            <text class="sub__t">充值记录加载失败</text>
            <view class="sub__link" hover-class="sub__link--tap" @tap="load"><text>重试</text></view>
          </view>
          <view v-else-if="!records.length" class="sub">
            <text class="sub__t">暂无充值记录</text>
          </view>

          <view v-for="r in records" :key="r.id" class="rec">
            <view class="rec__main">
              <text class="rec__no num">{{ r.rechargeNo }}</text>
              <text class="rec__t num">{{ fmtTime(r.createTime) }}</text>
              <text class="rec__meta num">
                充值 ¥{{ money(r.rechargeAmount) }} · 赠送 ¥{{ money(r.giftAmount) }} · 到账 ¥{{ money(r.totalAmount) }}
              </text>
            </view>
            <text class="rec__st" :class="'rec__st--' + payStateKey(r.payState)">
              {{ payStateText(r.payState) }}
            </text>
          </view>
          <text v-if="records.length" class="rec__end">仅展示最近 {{ records.length }} 条</text>
        </view>

        <view class="tips">
          <text class="tips__i">· 余额仅限「{{ brandName }}」品牌下网点使用，不可跨品牌结算</text>
          <text class="tips__i">· 充值后如需退款，请联系品牌客服 {{ hotline }} 处理</text>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'
import { requireSession } from '../../services/auth'
import { brandHotline, brandName, loadBrand } from '../../services/brand'
import {
  createRechargeWxOrder,
  getNearestPoint,
  getRechargeAccount,
  getRechargeConfigs,
  getRechargeRecords,
  type RechargeAccount,
  type RechargeConfig,
  type RechargeRecord,
} from '../../services/api'

/** 页面局部状态：加载中 / 失败 / 有数据（空数据由模板按数组长度判断） */
type LoadState = 'loading' | 'error' | 'ready'

const needLogin = ref(false)
const accState = ref<LoadState>('loading')
const cfgState = ref<LoadState>('loading')
const recState = ref<LoadState>('loading')

const account = ref<RechargeAccount | null>(null)
const configs = ref<RechargeConfig[]>([])
const records = ref<RechargeRecord[]>([])
/** 充值按网点账户记账，档位未绑定网点时后端要求必传 pointId */
const pointId = ref('')
const pickedId = ref('')
const paying = ref(false)

/** 客服电话：优先品牌配置，没配就回退原页面写死的号码 */
const hotline = computed(() => brandHotline.value || '400-820-6611')

/**
 * 仅用于模板判空：accState !== 'ready' 时页面不会渲染余额卡，
 * 所以这里的 0 不会被当成真实余额显示。
 */
const EMPTY_ACCOUNT: RechargeAccount = {
  totalAccountAmountBalance: 0,
  totalAccountRechargeBalance: 0,
  totalAccountGiftBalance: 0,
  totalAccountDepositBucketBalance: 0,
  totalAccountDepositAmountBalance: 0,
  totalAccountRemainingTicketTimes: 0,
  pointAccountAmountBalance: 0,
  pointAccountRechargeBalance: 0,
  pointAccountGiftBalance: 0,
  pointAccountDepositBucketBalance: 0,
  pointAccountDepositAmountBalance: 0,
  pointAccountRemainingTicketTimes: 0,
  depositBucketNum: 0,
  returnBucketNum: 0,
  damagedBucketNum: 0,
  currentBucketNum: 0,
}
const acc = computed<RechargeAccount>(() => account.value || EMPTY_ACCOUNT)

/** 网点账户与总账户不等才提示「当前网点可用」；不传 merchantNo 时两者相等 */
const pointDiffers = computed(
  () =>
    Math.abs(
      (Number(acc.value.pointAccountAmountBalance) || 0) -
        (Number(acc.value.totalAccountAmountBalance) || 0),
    ) > 0.005,
)

const picked = computed(() => configs.value.find((c) => c.id === pickedId.value) || null)

/** 金额统一两位小数；后端 BigDecimal 可能是字符串，先转数字 */
const money = (v?: number | string | null) => (Number(v) || 0).toFixed(2)

const p2 = (n: number) => (n < 10 ? `0${n}` : `${n}`)

/**
 * 后端时间两种格式统一成 'YYYY-MM-DD HH:mm'：
 * - 订单 / 流水类：'2026-11-29 09:30:00'，已是本地时间口径，直接截断到分
 * - 水票类 ISO：'2026-11-19T00:30:12.000+00:00'（UTC），要换算到本地时区
 */
function fmtTime(v?: string | null) {
  if (!v) return ''
  if (v.includes('T')) {
    const d = new Date(v)
    if (!isNaN(d.getTime())) {
      return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`
    }
  }
  return v.replace('T', ' ').slice(0, 16)
}

/** 档位赠送：赠送金额与赠送桶数是两个独立字段，都有时一起显示 */
function giftText(c: RechargeConfig) {
  const parts: string[] = []
  if ((Number(c.giftAmount) || 0) > 0) parts.push(`送 ¥${money(c.giftAmount)}`)
  if ((Number(c.giftBucketNum) || 0) > 0) parts.push(`送 ${c.giftBucketNum} 桶`)
  return parts.join(' · ')
}

/** payState：0 待支付 1 已支付 2 已退款 */
const PAY_STATE: Record<string, string> = { '0': '待支付', '1': '已支付', '2': '已退款' }
const payStateText = (s?: string) => PAY_STATE[String(s)] || '未知状态'
const payStateKey = (s?: string) => (PAY_STATE[String(s)] ? String(s) : 'x')

/**
 * 刷新账户 / 档位 / 记录。
 * silent=true 用于支付后的静默刷新：某块失败时保留旧数据，不把已经能看的页面打回错误态。
 * requestOrNull 返回 null 就是失败，不做任何 mock 兜底。
 */
async function refresh(silent = false) {
  // 档位要按网点查、发起支付也要带 pointId，和选品页一样先取最近网点
  const point = await getNearestPoint()
  pointId.value = point?.id || ''

  const [accRes, cfgRes, recRes] = await Promise.all([
    getRechargeAccount(),
    getRechargeConfigs(pointId.value ? { pointId: pointId.value } : undefined),
    getRechargeRecords({ pageNo: 1, pageSize: 10 }),
  ])

  if (accRes) {
    account.value = accRes
    accState.value = 'ready'
  } else if (!silent) {
    accState.value = 'error'
  }

  if (cfgRes) {
    configs.value = cfgRes
    cfgState.value = 'ready'
    // 原选中档位还在就保留，否则默认选第一个
    if (!cfgRes.some((c) => c.id === pickedId.value)) pickedId.value = cfgRes[0]?.id || ''
  } else if (!silent) {
    cfgState.value = 'error'
  }

  if (recRes) {
    records.value = recRes.rows || []
    recState.value = 'ready'
  } else if (!silent) {
    recState.value = 'error'
  }
}

let busy = false
async function load() {
  if (busy) return
  busy = true
  accState.value = 'loading'
  cfgState.value = 'loading'
  recState.value = 'loading'
  try {
    const ok = await requireSession()
    if (!ok) {
      needLogin.value = true
      return
    }
    needLogin.value = false
    await refresh()
  } finally {
    busy = false
  }
}

async function onRecharge() {
  const cfg = picked.value
  if (!cfg || paying.value) return

  const gift = giftText(cfg)
  const res = await Taro.showModal({
    title: '确认充值',
    content: `充值 ¥${money(cfg.rechargeAmount)}${gift ? `，${gift}` : ''}，支付后立即到账。`,
    confirmText: '去支付',
    confirmColor: '#0F62D6',
    cancelText: '取消',
  }).catch(() => null)
  if (!res?.confirm) return

  // 档位自己绑了网点就用档位的；两边都没有 pointId 时后端会报「未选择充值网点」，这里先拦住
  const pid = cfg.pointId || pointId.value
  if (!pid) {
    Taro.showToast({ title: '未获取到服务网点，暂时无法充值', icon: 'none' })
    return
  }

  paying.value = true
  try {
    // 金额一律以服务端档位为准，前端只传 configId
    const order = await createRechargeWxOrder({ configId: cfg.id, pointId: pid })
    try {
      await Taro.requestPayment(order.payParams as any)
      Taro.showToast({ title: '充值成功', icon: 'none' })
      await refresh(true)
    } catch (e: any) {
      const msg = String(e?.errMsg || '')
      if (msg.includes('cancel')) {
        Taro.showToast({ title: '已取消支付', icon: 'none' })
      } else {
        Taro.showToast({ title: '支付未完成，请重试', icon: 'none' })
      }
      // 取消 / 失败时后端已生成待支付记录，刷新一下让用户能在记录里看到
      await refresh(true)
    }
  } catch (e) {
    // createRechargeWxOrder 走的是 request，失败时已经弹过 toast，这里不再重复提示
  } finally {
    paying.value = false
  }
}

onMounted(async () => {
  await loadBrand()
  await load()
})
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

.card {
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);
  padding: r(16);

  & + & {
    margin-top: r(12);
  }
}

.bal {
  text-align: center;
  padding: r(20) r(16) r(16);

  &__k {
    display: block;
    font-size: r(12);
    color: var(--n500);
  }

  &__v {
    display: block;
    margin-top: r(4);
    font-size: r(32);
    line-height: 1.25;
    font-weight: 600;
    color: var(--n900);
    letter-spacing: -0.01em;
  }

  &__sub {
    display: block;
    margin-top: r(4);
    font-size: r(11);
    color: var(--n400);
  }

  /* 网点账户与总账户不一致时的补充说明 */
  &__point {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--warn);
  }

  &__line {
    height: 1rpx;
    margin: r(14) 0 r(10);
    background: var(--line);
  }

  &__note {
    display: block;
    font-size: r(11);
    line-height: 1.6;
    color: var(--n400);
  }
}

.sec {
  &__t {
    display: block;
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__d {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--n400);
  }
}

.plans {
  display: flex;
  flex-wrap: wrap;
  gap: r(8);
  margin-top: r(12);
}

.plan {
  position: relative;
  flex: 1 1 28%;
  min-width: r(92);
  padding: r(12) r(4);
  border-radius: r(12);
  border: 1rpx solid var(--line);
  background: #ffffff;
  text-align: center;

  &--on {
    border-color: var(--p);
    border-width: 2rpx;
    background: var(--p-soft);
  }

  &--tap {
    opacity: 0.8;
  }

  /* 角标文案来自服务端档位 label，原来的「推荐」写死在前端 */
  &__hot {
    position: absolute;
    top: r(-1);
    right: r(-1);
    max-width: 70%;
    height: r(18);
    padding: 0 r(6);
    border-radius: 0 r(12) 0 r(8);
    background: var(--p);
    color: #ffffff;
    font-size: r(11);
    line-height: r(18);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__amt {
    display: block;
    font-size: r(18);
    font-weight: 600;
    color: var(--n900);
  }

  &__bonus {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: #d92d20;
  }
}

.payway {
  display: flex;
  align-items: center;
  gap: r(8);
  margin-top: r(16);
  padding-top: r(14);
  border-top: 1rpx solid var(--line);

  &__t {
    flex: 1;
    min-width: 0;
    font-size: r(13);
    color: var(--n700);
  }

  &__v {
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }
}

.btn {
  height: r(46);
  margin-top: r(12);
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

  &--off {
    background: #cbd5e1;
  }
}

/* 整页状态：加载中 / 失败 / 未登录 */
.state {
  margin-top: r(28);
  padding: r(24) r(16);
  text-align: center;

  &__t {
    display: block;
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__d {
    display: block;
    margin-top: r(6);
    font-size: r(12);
    color: var(--n500);
  }

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: r(36);
    margin-top: r(14);
    padding: 0 r(26);
    border-radius: r(18);
    background: var(--p);
    color: #ffffff;
    font-size: r(13);

    &--tap {
      background: var(--p-dark);
    }
  }
}

/* 卡片内的空态 / 局部失败 */
.sub {
  padding: r(18) 0 r(4);
  text-align: center;

  &__t {
    display: block;
    font-size: r(13);
    color: var(--n500);
  }

  &__d {
    display: block;
    margin-top: r(4);
    font-size: r(11);
    color: var(--n400);
  }

  &__link {
    display: inline-block;
    margin-top: r(8);
    font-size: r(12);
    color: var(--p);

    &--tap {
      opacity: 0.6;
    }
  }
}

/* 充值记录 */
.rec {
  display: flex;
  align-items: flex-start;
  gap: r(10);
  padding: r(12) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: 0;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__no {
    display: block;
    font-size: r(12);
    color: var(--n700);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__t {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }

  &__meta {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    line-height: 1.6;
    color: var(--n500);
  }

  &__st {
    flex: none;
    height: r(20);
    padding: 0 r(6);
    border-radius: r(4);
    background: var(--bg);
    color: var(--n500);
    font-size: r(11);
    line-height: r(20);

    &--1 {
      background: #e9f6ee;
      color: #15803d;
    }

    &--0 {
      background: #fdf3e4;
      color: #b45309;
    }

    &--2 {
      background: #fdecea;
      color: #d92d20;
    }
  }

  &__end {
    display: block;
    padding-top: r(8);
    text-align: center;
    font-size: r(11);
    color: var(--n400);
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
</style>
