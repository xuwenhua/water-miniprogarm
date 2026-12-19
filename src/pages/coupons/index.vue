<template>
  <view class="page">
    <NavBar title="优惠券" />

    <view class="body">
      <!-- 未登录：requireSession 返回 false 时不发请求 -->
      <view v-if="needLogin" class="state">
        <text class="state__t">请先登录</text>
        <text class="state__d">登录后即可查看我的优惠券</text>
      </view>

      <view v-else-if="loadState === 'loading'" class="state">
        <text class="state__t">加载中…</text>
        <text class="state__d">正在获取优惠券</text>
      </view>

      <view v-else-if="loadState === 'error'" class="state">
        <text class="state__t">优惠券加载失败</text>
        <text class="state__d">网络或服务异常，请稍后重试</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="load">
          <text>重试</text>
        </view>
      </view>

      <template v-else>
        <view class="hd">
          <text class="hd__n num">{{ usable.length }}</text>
          <text class="hd__t">张可用</text>
          <text v-if="soonCount" class="hd__warn">· {{ soonCount }} 张 30 天内到期</text>
        </view>

        <!-- 后端只有「按 state 查」，这里一次拉全部再分组，所以 tab 是纯前端切换 -->
        <view class="tabs">
          <view
            v-for="t in TABS"
            :key="t.key"
            class="tab"
            :class="{ 'tab--on': tab === t.key }"
            hover-class="tab--tap"
            :hover-stay-time="60"
            @tap="tab = t.key"
          >
            <text>{{ t.name }}</text>
            <text class="tab__n num">{{ countOf(t.key) }}</text>
          </view>
        </view>

        <view v-if="!list.length" class="empty">
          <text class="empty__t">{{ emptyText }}</text>
          <text class="empty__d">后端没有领券接口，优惠券由品牌活动发放</text>
        </view>

        <view
          v-for="c in list"
          :key="c.id"
          class="cp"
          :class="{ 'cp--off': tab !== '0' }"
        >
          <view class="cp__left">
            <text class="cp__amt" :class="{ 'cp__amt--word': !isAmount(c) }">{{ faceText(c) }}</text>
            <text class="cp__th">{{ thresholdText(c) }}</text>
          </view>

          <view class="cp__main">
            <view class="cp__row">
              <text class="cp__title">{{ c.couponName }}</text>
              <text class="cp__type">{{ typeText(c) }}</text>
            </view>
            <text class="cp__scope">{{ line2(c) }}</text>
            <text
              v-if="line3(c)"
              class="cp__exp"
              :class="{
                'cp__exp--warn': tab === '0',
                'cp__exp--off': tab !== '0',
              }"
            >
              {{ line3(c) }}
            </text>
          </view>
        </view>

        <view class="tips">
          <text class="tips__i">· 同一订单限用一张券，优惠券不与水票抵扣叠加</text>
          <text class="tips__i">· 券按到期时间先后推荐，过期后自动失效，不可补发</text>
          <!-- 后端没有领券接口，原设计里的「领券」入口不存在，这里只做说明 -->
          <text class="tips__i">· 优惠券由品牌活动发放，暂不支持自助领取</text>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import NavBar from '../../components/NavBar.vue'
import { requireSession } from '../../services/auth'
import { getMyCoupons, type UserCoupon } from '../../services/api'

type LoadState = 'loading' | 'error' | 'ready'
/** state：0 未使用 1 已使用 2 已过期 */
type TabKey = '0' | '1' | '2'

const TABS: Array<{ key: TabKey; name: string }> = [
  { key: '0', name: '可用' },
  { key: '1', name: '已使用' },
  { key: '2', name: '已过期' },
]

const needLogin = ref(false)
const loadState = ref<LoadState>('loading')
const all = ref<UserCoupon[]>([])
const tab = ref<TabKey>('0')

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

/** 解析成时间戳：iOS 的 Date 不认 '2026-11-29 09:30:00'，把 - 换成 / 再解析 */
function ts(v?: string | null) {
  if (!v) return NaN
  return new Date(v.includes('T') ? v : v.replace(/-/g, '/')).getTime()
}

/** 到期提醒按本地时间算：距到期不足 30 天就提示 */
function daysLeft(v?: string | null) {
  const t = ts(v)
  if (isNaN(t)) return 9999
  return Math.ceil((t - Date.now()) / 86400000)
}

/** 分组：以后端 state 为准；state=0 但本地已过期的也归到已过期，避免展示一张用不了的券 */
function bucketOf(c: UserCoupon): TabKey {
  const s = String(c.state)
  if (s === '1') return '1'
  if (s === '2') return '2'
  const t = ts(c.expireTime)
  if (!isNaN(t) && t < Date.now()) return '2'
  return '0'
}

const usable = computed(() => all.value.filter((c) => bucketOf(c) === '0'))

const soonCount = computed(() => usable.value.filter((c) => daysLeft(c.expireTime) <= 30).length)

const countOf = (k: TabKey) => all.value.filter((c) => bucketOf(c) === k).length

/** 可用按到期升序（快过期的先提醒）；已使用 / 已过期按时间倒序 */
const list = computed(() => {
  const arr = all.value.filter((c) => bucketOf(c) === tab.value)
  const key = (c: UserCoupon) => ts(tab.value === '1' ? c.useTime : c.expireTime) || 0
  const desc = tab.value !== '0'
  return [...arr].sort((a, b) => (desc ? key(b) - key(a) : key(a) - key(b)))
})

const EMPTY_TEXT: Record<TabKey, string> = {
  '0': '暂无可用优惠券',
  '1': '暂无已使用的优惠券',
  '2': '暂无已过期的优惠券',
}
const emptyText = computed(() => EMPTY_TEXT[tab.value])

/** 满减券才有 amount；折扣券 amount 为 null，用 discount */
const isAmount = (c: UserCoupon) => c.amount !== null && c.amount !== undefined

/**
 * 折扣口径文档没写明是 8.5 还是 0.85：
 * <=1 按 0.85 折算成「8.5折」，>1 直接当 8.5 用，两种口径都不会显示错。
 */
function discountText(d: number) {
  const v = Number(d) || 0
  const zhe = v > 0 && v <= 1 ? v * 10 : v
  return `${Math.round(zhe * 10) / 10}折`
}

function faceText(c: UserCoupon) {
  if (isAmount(c)) {
    const n = Number(c.amount) || 0
    return `¥${Number.isInteger(n) ? n : n.toFixed(2)}`
  }
  if (c.discount !== null && c.discount !== undefined) return discountText(Number(c.discount))
  return '优惠券'
}

function thresholdText(c: UserCoupon) {
  const m = Number(c.minAmount) || 0
  return m > 0 ? `满 ${m} 可用` : '无门槛'
}

/** couponType 的枚举值文档没定义，先按字段形态给类型标签，不猜具体编码 */
function typeText(c: UserCoupon) {
  if (isAmount(c)) return '满减券'
  if (c.discount !== null && c.discount !== undefined) return '折扣券'
  return '优惠券'
}

/** 第二行：原设计的「适用范围」后端不返回，改成最有用的时间信息 */
function line2(c: UserCoupon) {
  if (tab.value === '1') return c.useTime ? `使用于 ${fmtTime(c.useTime)}` : '已使用'
  return c.expireTime ? `有效期至 ${fmtTime(c.expireTime)}` : '长期有效'
}

/** 第三行：可用看剩余天数，已使用看关联订单，已过期直接标记 */
function line3(c: UserCoupon) {
  if (tab.value === '1') return c.orderId ? `关联订单 ${c.orderId}` : ''
  if (tab.value === '2') return '已过期'
  const d = daysLeft(c.expireTime)
  return d <= 30 ? `仅剩 ${Math.max(d, 0)} 天` : ''
}

let busy = false
async function load() {
  if (busy) return
  busy = true
  loadState.value = 'loading'
  try {
    const ok = await requireSession()
    if (!ok) {
      needLogin.value = true
      return
    }
    needLogin.value = false
    // state 不传 = 全部；requestOrNull 返回 null 就是失败，不做 mock 兜底
    const data = await getMyCoupons()
    if (!data) {
      loadState.value = 'error'
      return
    }
    all.value = data
    loadState.value = 'ready'
  } finally {
    busy = false
  }
}

onMounted(load)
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

.hd {
  display: flex;
  align-items: baseline;
  gap: r(5);
  padding: r(2) r(2) r(10);

  &__n {
    font-size: r(20);
    font-weight: 600;
    color: var(--n900);
  }

  &__t {
    font-size: r(12);
    color: var(--n500);
  }

  &__warn {
    font-size: r(11);
    color: #b45309;
  }
}

.tabs {
  display: flex;
  gap: r(8);
  margin-bottom: r(10);
}

.tab {
  flex: 1;
  height: r(34);
  border-radius: r(17);
  background: #ffffff;
  color: var(--n500);
  font-size: r(13);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: r(4);

  &--on {
    background: var(--p);
    color: #ffffff;
    font-weight: 500;
  }

  &--tap {
    opacity: 0.8;
  }

  &__n {
    font-size: r(11);
    opacity: 0.85;
  }
}

.cp {
  display: flex;
  overflow: hidden;
  background: #ffffff;
  border-radius: r(14);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(10);
  }

  &--off {
    opacity: 0.55;
  }

  /* 左侧券面：品牌统一主色，不用彩虹色区分类型 */
  &__left {
    flex: none;
    width: r(88);
    padding: r(14) r(6);
    background: var(--p);
    color: #ffffff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }

  &--off &__left {
    background: #94a3b8;
  }

  &__amt {
    font-size: r(24);
    line-height: 1.2;
    font-weight: 600;
    letter-spacing: -0.01em;

    &--word {
      font-size: r(15);
    }
  }

  &__th {
    margin-top: r(3);
    font-size: r(11);
    color: rgba(255, 255, 255, 0.85);
  }

  &__main {
    flex: 1;
    min-width: 0;
    padding: r(12);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    gap: r(8);
  }

  &__title {
    flex: 1;
    min-width: 0;
    font-size: r(13);
    font-weight: 600;
    line-height: 1.5;
    color: var(--n900);
  }

  &__type {
    flex: none;
    height: r(18);
    padding: 0 r(5);
    border-radius: r(3);
    background: var(--p-soft);
    color: var(--p);
    font-size: r(11);
    line-height: r(18);
  }

  &--off &__type {
    background: var(--bg);
    color: var(--n500);
  }

  &__scope {
    display: block;
    margin-top: r(4);
    font-size: r(11);
    line-height: 1.5;
    color: var(--n400);
  }

  &__exp {
    display: block;
    margin-top: r(5);
    font-size: r(11);
    color: var(--n500);

    &--warn {
      color: #b45309;
      font-weight: 500;
    }

    &--off {
      color: var(--n400);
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

/* 当前 tab 没有券 */
.empty {
  padding: r(36) r(16);
  text-align: center;

  &__t {
    display: block;
    font-size: r(14);
    font-weight: 600;
    color: var(--n700);
  }

  &__d {
    display: block;
    margin-top: r(6);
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
