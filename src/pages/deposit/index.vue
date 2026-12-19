<template>
  <view class="page">
    <NavBar title="押桶押金中心" />

    <view class="body">
      <!-- 未登录：requireSession 返回 false 时不发请求 -->
      <view v-if="needLogin" class="state">
        <text class="state__t">请先登录</text>
        <text class="state__d">登录后即可查看押桶与押金</text>
      </view>

      <!-- 汇总是本页主数据：加载中 / 失败整页给状态 -->
      <view v-else-if="accState === 'loading'" class="state">
        <text class="state__t">加载中…</text>
        <text class="state__d">正在获取押桶汇总与流水</text>
      </view>

      <view v-else-if="accState === 'error'" class="state">
        <text class="state__t">押桶信息加载失败</text>
        <text class="state__d">网络或服务异常，请稍后重试</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="load">
          <text>重试</text>
        </view>
      </view>

      <template v-else>
        <!-- 汇总没有单独接口，用 getRechargeAccount 的押桶字段 -->
        <view class="card sum">
          <view class="sum__row">
            <view class="sum__i">
              <text class="sum__v num sum__v--acc">{{ acc.currentBucketNum }}</text>
              <text class="sum__k">当前在押（桶）</text>
            </view>
            <view class="sum__i">
              <text class="sum__v num">¥{{ money(acc.totalAccountDepositAmountBalance) }}</text>
              <text class="sum__k">押金合计</text>
            </view>
          </view>
          <view class="sum__sub">
            <view class="sum__s">
              <text class="sum__sv num">{{ acc.depositBucketNum }}</text>
              <text class="sum__sk">累计押桶</text>
            </view>
            <view class="sum__s">
              <text class="sum__sv num">{{ acc.returnBucketNum }}</text>
              <text class="sum__sk">累计退桶</text>
            </view>
            <view class="sum__s">
              <text class="sum__sv num">{{ acc.damagedBucketNum }}</text>
              <text class="sum__sk">累计报损</text>
            </view>
          </view>
        </view>

        <view class="card card--pad">
          <view class="rule">
            <AppIcon name="barrel" :size="18" color="#0E9384" :stroke="1.5" />
            <text class="rule__t">{{ ruleText }}</text>
          </view>
          <!-- 后端没有退桶申请接口，原来的「申请退桶退押金」按钮改成说明 + 联系客服 -->
          <text class="note">
            退桶需由配送员上门回收并验收，暂不支持线上申请；如需退桶退押金，请联系客服预约。
          </text>
          <view class="ghost" hover-class="ghost--tap" @tap="onCallService">
            <text>联系客服</text>
          </view>
        </view>

        <view class="card card--pad">
          <text class="sec__t">押桶记录</text>

          <view v-if="recState === 'error'" class="sub">
            <text class="sub__t">押桶记录加载失败</text>
            <view class="sub__link" hover-class="sub__link--tap" @tap="load"><text>重试</text></view>
          </view>
          <view v-else-if="!records.length" class="sub">
            <text class="sub__t">暂无押桶记录</text>
            <text class="sub__d">下单押桶、退桶或报损后会在这里生成流水</text>
          </view>

          <view v-for="r in records" :key="r.id" class="log">
            <view class="log__main">
              <text class="log__d">
                {{ fmtTime(r.createTime) }} · {{ typeText(r) }} {{ r.bucketNum }} 桶
              </text>
              <text class="log__o num">
                单桶押金 ¥{{ money(r.depositPrice) }}{{ r.orderId ? ` · 订单 ${r.orderId}` : '' }}
              </text>
              <text v-if="r.remark" class="log__o">{{ r.remark }}</text>
            </view>
            <text class="log__v num" :class="amountClass(r.type)">¥{{ money(r.totalAmount) }}</text>
          </view>

          <view v-if="records.length" class="more">
            <text v-if="moreError" class="more__t more__t--err" @tap="loadMore">加载失败，点击重试</text>
            <text v-else-if="loadingMore" class="more__t">加载中…</text>
            <text v-else-if="!hasMore" class="more__t">没有更多记录了</text>
          </view>
        </view>

        <view class="tips">
          <text class="tips__i">· 空桶属于循环资产，签收时配送员会核对「送满桶 / 收空桶」数量</text>
          <text class="tips__i">· 押桶、退桶、报损都会生成流水，金额以实际记录为准</text>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro, { useReachBottom } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'
import { requireSession } from '../../services/auth'
import { brandHotline, loadBrand } from '../../services/brand'
import {
  getDepositRecords,
  getRechargeAccount,
  type DepositRecord,
  type RechargeAccount,
} from '../../services/api'

/** 页面局部状态：加载中 / 失败 / 有数据（空数据由模板按数组长度判断） */
type LoadState = 'loading' | 'error' | 'ready'

const PAGE_SIZE = 10
const FALLBACK_HOTLINE = '4008206611'

const needLogin = ref(false)
const accState = ref<LoadState>('loading')
const recState = ref<LoadState>('loading')

const account = ref<RechargeAccount | null>(null)
const records = ref<DepositRecord[]>([])
const pageNo = ref(1)
const pages = ref(1)
const total = ref(0)
const loadingMore = ref(false)
const moreError = ref(false)

/**
 * 仅用于模板判空：accState !== 'ready' 时页面不会渲染汇总卡，
 * 所以这里的 0 不会被当成真实数据展示。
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

/** type：1 押桶 2 退桶 3 报损；typeDesc 后端没给时按编码兜底 */
const TYPE_TEXT: Record<string, string> = { '1': '押桶', '2': '退桶', '3': '报损' }
const typeText = (r: DepositRecord) => r.typeDesc || TYPE_TEXT[String(r.type)] || '押桶记录'

/** 金额颜色：押桶是押金增加，退桶是退回，报损是扣款 */
function amountClass(type?: string) {
  const t = String(type)
  if (t === '2') return 'log__v--back'
  if (t === '3') return 'log__v--bad'
  return 'log__v--on'
}

/**
 * 单桶押金没有独立接口，取流水里最近一条的 depositPrice（后端按创建时间倒序返回）。
 * 没有流水就不显示单桶价，避免凭空写一个数字。
 */
const unitPrice = computed(() => (records.value.length ? records.value[0].depositPrice : null))

const ruleText = computed(() =>
  unitPrice.value === null
    ? '空桶押金按桶计，退桶验收无误后 1–3 个工作日原路退回'
    : `押金 ¥${money(unitPrice.value)}/桶，退桶验收无误后 1–3 个工作日原路退回`,
)

/** pages 不可靠时退回按 total 判断，避免该有的下一页被吞掉 */
const hasMore = computed(() =>
  pages.value > 0 ? pageNo.value < pages.value : records.value.length < total.value,
)

function applyPage(res: { rows?: DepositRecord[]; pages?: number; total?: number }, append: boolean) {
  const rows = res.rows || []
  if (!append) {
    records.value = rows
  } else {
    // 翻页期间后端可能插入新流水，id 重复的不再追加
    const seen = new Set(records.value.map((r) => r.id))
    records.value = [...records.value, ...rows.filter((r) => !seen.has(r.id))]
  }
  // 页码以前端自己累加的为准：后端 current 回显若不可靠，用它会反复拉同一页
  pages.value = Number(res.pages) || 0
  total.value = Number(res.total) || 0
}

let busy = false
async function load() {
  if (busy) return
  busy = true
  accState.value = 'loading'
  recState.value = 'loading'
  moreError.value = false
  try {
    const ok = await requireSession()
    if (!ok) {
      needLogin.value = true
      return
    }
    needLogin.value = false

    // requestOrNull 返回 null 就是失败，不做 mock 兜底
    const [accRes, page] = await Promise.all([
      getRechargeAccount(),
      getDepositRecords({ pageNo: 1, pageSize: PAGE_SIZE }),
    ])

    if (accRes) {
      account.value = accRes
      accState.value = 'ready'
    } else {
      accState.value = 'error'
    }

    if (page) {
      pageNo.value = 1
      applyPage(page, false)
      recState.value = 'ready'
    } else {
      recState.value = 'error'
    }
  } finally {
    busy = false
  }
}

async function loadMore() {
  if (loadingMore.value || recState.value !== 'ready' || !hasMore.value) return
  loadingMore.value = true
  moreError.value = false
  const next = pageNo.value + 1
  const page = await getDepositRecords({ pageNo: next, pageSize: PAGE_SIZE })
  if (page) {
    pageNo.value = next
    applyPage(page, true)
  } else {
    moreError.value = true
  }
  loadingMore.value = false
}

useReachBottom(loadMore)

/** 客服电话：品牌配置优先，没配就回退原页面写死的号码；拨号只认数字 */
async function onCallService() {
  await loadBrand()
  const phone = (brandHotline.value || '').replace(/\D/g, '') || FALLBACK_HOTLINE
  Taro.makePhoneCall({ phoneNumber: phone }).catch(() => {})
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

  & + & {
    margin-top: r(12);
  }

  &--pad {
    padding: r(16);
  }
}

.sum {
  /* 上排两个主数字：当前在押 / 押金合计 */
  &__row {
    display: flex;
    padding: r(16) 0 r(12);
  }

  &__i {
    flex: 1;
    text-align: center;
    position: relative;

    & + &::before {
      content: '';
      position: absolute;
      left: 0;
      top: r(4);
      bottom: r(4);
      width: 1rpx;
      background: var(--line);
    }
  }

  &__v {
    display: block;
    font-size: r(22);
    line-height: 1.3;
    font-weight: 600;
    color: var(--n900);

    &--acc {
      color: var(--acc);
    }
  }

  &__k {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--n500);
  }

  /* 下排三个累计数 */
  &__sub {
    display: flex;
    padding: r(12) 0 r(14);
    border-top: 1rpx solid var(--line);
  }

  &__s {
    flex: 1;
    text-align: center;
  }

  &__sv {
    display: block;
    font-size: r(15);
    line-height: 1.3;
    font-weight: 600;
    color: var(--n700);
  }

  &__sk {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }
}

.rule {
  display: flex;
  align-items: flex-start;
  gap: r(7);
  padding: r(10) r(12);
  border-radius: r(10);
  background: var(--acc-soft);

  &__t {
    flex: 1;
    min-width: 0;
    font-size: r(11);
    line-height: 1.65;
    color: #0b6b60;
  }
}

/* 没有退桶申请接口后的说明文字 */
.note {
  display: block;
  margin-top: r(10);
  font-size: r(11);
  line-height: 1.7;
  color: var(--n500);
}

.ghost {
  height: r(40);
  margin-top: r(12);
  border-radius: r(20);
  border: 1rpx solid var(--acc);
  color: var(--acc);
  font-size: r(14);
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;

  &--tap {
    background: var(--acc-soft);
  }
}

.sec__t {
  display: block;
  font-size: r(14);
  font-weight: 600;
  color: var(--n900);
}

.log {
  display: flex;
  align-items: flex-start;
  gap: r(10);
  padding: r(11) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: 0;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__d {
    display: block;
    font-size: r(12);
    line-height: 1.6;
    color: var(--n700);
  }

  &__o {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }

  &__v {
    flex: none;
    padding-top: r(1);
    font-size: r(13);
    font-weight: 500;
    color: var(--n500);

    &--on {
      color: #b45309;
    }

    &--back {
      color: #15803d;
    }

    &--bad {
      color: #d92d20;
    }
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

/* 触底加载的状态行 */
.more {
  padding-top: r(10);
  text-align: center;

  &__t {
    font-size: r(11);
    color: var(--n400);

    &--err {
      color: var(--p);
    }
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
