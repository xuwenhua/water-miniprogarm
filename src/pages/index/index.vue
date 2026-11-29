<template>
  <view class="home">
    <!-- 吸顶导航：初始透明浮于海报，滚动后变白并显示社区名 -->
    <view
      class="topbar"
      :class="{ 'topbar--stuck': stuck }"
      :style="'padding-top:' + statusBarHeight + 'px'"
    >
      <view class="topbar__bar" :style="'height:' + navBarHeight + 'px'">
        <view v-if="!stuck" class="topbar__brand">
          <AppIcon name="drop" :size="20" color="#ffffff" :stroke="1.6" />
          <text class="topbar__name">{{ brandName }}</text>
        </view>
        <view v-else class="topbar__comm" @tap="onSwitchCommunity">
          <text class="topbar__name topbar__name--dark">{{ community.name }}</text>
          <AppIcon name="chevd" :size="16" color="#0F172A" :stroke="1.8" />
        </view>
      </view>
    </view>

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
        <view class="poster__stats">
          <view class="poster__stat">
            <text>累计送水</text>
            <text class="poster__num">{{ buckets }}</text>
            <text class="poster__unit">桶</text>
          </view>
          <view class="poster__stat poster__stat--r">
            <text>服务家庭</text>
            <text class="poster__num">{{ users }}</text>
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
          <text class="entry__fast" :class="{ 'entry__fast--dim': mode !== 'delivery' }">30分钟达</text>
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
        <view class="entry__loc">
          <view class="entry__loc-main">
            <text class="entry__comm">{{ community.name }}</text>
            <text class="entry__desc">{{ stationDesc }}</text>
          </view>
          <view class="entry__pin">
            <AppIcon name="pin" :size="16" color="#0F62D6" />
          </view>
        </view>
        <view class="entry__tip">
          <AppIcon name="bell" :size="14" color="#0F62D6" :stroke="1.6" />
          <text class="entry__tip-txt">{{ modeTip }}</text>
        </view>
        <view class="entry__cta" hover-class="entry__cta--tap" @tap="goOrder">
          <text>立即下单</text>
        </view>
        <text class="entry__note">在线挑选商品 · 送水上门 30 分钟达</text>
      </view>
      </view>
    </view>

    <!-- 快捷入口 -->
    <view class="quick3">
      <view class="quick3__item" hover-class="quick3__item--tap" @tap="onQuick('ticket')">
        <view class="quick3__ic" style="background: #dde8ff">
          <AppIcon name="ticket" :size="20" color="#1668F0" />
        </view>
        <text class="quick3__txt">水票兑换</text>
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

    <!-- 再来一单 -->
    <view class="reorder" hover-class="reorder--tap" @tap="onReorder">
      <view class="reorder__ic">
        <AppIcon name="clock" :size="20" color="#0F62D6" />
      </view>
      <view class="reorder__main">
        <text class="reorder__title">再来一单：{{ REORDER_ITEM.title }} × {{ REORDER_ITEM.qty }}</text>
        <text class="reorder__desc">上次 11-19 送至 3 栋 2 单元 601 · 已回收 2</text>
      </view>
      <view class="reorder__btn"><text>复购</text></view>
    </view>

    <!-- 优惠活动 -->
    <view class="section">
      <view class="section__head">
        <view class="section__bar" />
        <text class="section__title">优惠活动</text>
      </view>
      <view class="acts">
        <view class="act-big" hover-class="act--tap" @tap="onActivity('ticket')">
          <view class="act-big__drop">
            <AppIcon name="drop" :size="38" color="#BCD6FF" :stroke="1.4" />
          </view>
          <view class="act-big__head">
            <text class="act-big__title">买水票更优惠</text>
            <text class="act-big__tag">多买多省</text>
          </view>
          <view class="act-big__desc">
            <text>买水票更划算</text>
            <text>多买多省 · 直抵</text>
          </view>
          <view class="act-big__card">
            <text class="act-big__card-top">{{ brandName }}</text>
            <text class="act-big__card-num">10+1</text>
          </view>
        </view>

        <view class="acts__col">
          <view class="act-sm" hover-class="act--tap" @tap="onActivity('newcomer')">
            <text class="act-sm__title">新人福利</text>
            <view class="act-sm__row">
              <text class="act-sm__money">5 元</text>
              <text class="act-sm__desc">首单立减</text>
            </view>
            <view class="act-sm__ic act-sm__ic--red">
              <AppIcon name="gift" :size="17" color="#FFFFFF" :stroke="1.7" />
            </view>
          </view>

          <view class="act-sm act-sm--indigo" hover-class="act--tap" @tap="onActivity('monthly')">
            <text class="act-sm__title">包月水票</text>
            <view class="act-sm__row">
              <text class="act-sm__desc">8 桶 ¥136 · 每桶 ¥17</text>
            </view>
            <view class="act-sm__ic act-sm__ic--indigo">
              <AppIcon name="ticket" :size="17" color="#FFFFFF" :stroke="1.7" />
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 品牌公告 -->
    <view class="notice">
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
import Taro, { usePageScroll } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'
import { getNavLayout } from '../../utils/layout'
import { getHomeStatistics, getNotices } from '../../services/api'
import { brandName, loadBrand } from '../../services/brand'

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

const community = ref({
  name: '阳光花园小区',
  station: '阳光花园水站',
  dist: '320m',
  time: '约 30 分钟送达',
})

const stationDesc = computed(() =>
  mode.value === 'delivery'
    ? `服务网点：${community.value.station} · 距您 ${community.value.dist} · ${community.value.time}`
    : `自取网点：${community.value.station} · 距您 ${community.value.dist}`,
)

const modeTip = computed(() =>
  mode.value === 'delivery'
    ? '满 2 桶免配送费，无电梯 4 楼以上 +1 元/桶'
    : '到店出示取件码即可，营业时间 08:00–20:30',
)

function setMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
}

function goOrder() {
  Taro.navigateTo({ url: '/pages/goods/index' })
}

function onSwitchCommunity() {
  Taro.showToast({ title: '社区切换待接入', icon: 'none' })
}

/** 快捷入口落地页：空桶回收归到押金中心，领券中心即优惠券列表 */
const QUICK_PAGE: Record<string, string> = {
  recycle: '/pages/deposit/index',
  coupon: '/pages/coupons/index',
}

/* ---------------- 服务端数据（拿不到就用本地兜底，不影响首页可用） ---------------- */
const fmtNum = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

/** 运营基数未配置时（接口返回 0）用设计稿的展示值，避免首页出现"累计送水 0 桶" */
const FALLBACK_BUCKETS = 128640
const FALLBACK_USERS = 21380

const buckets = ref(fmtNum(FALLBACK_BUCKETS))
const users = ref(fmtNum(FALLBACK_USERS))
const noticeText = ref(
  '11 月 25 日起冬季配送时间调整为 07:30–20:30；暴雨等恶劣天气可能延迟，敬请谅解。客服热线 400-820-6611。',
)

onMounted(async () => {
  loadBrand()
  const [st, notices] = await Promise.all([getHomeStatistics(), getNotices(1)])
  if (st) {
    // 阈值 100：运营基数没配时接口会给 0 或 1，直接展示反而像故障
    if (st.totalBucketCount >= 100) buckets.value = fmtNum(st.totalBucketCount)
    if (st.totalUserCount >= 100) users.value = fmtNum(st.totalUserCount)
  }
  const n = notices && notices[0]
  if (n && (n.content || n.title)) noticeText.value = n.content || n.title || ''
})

function onQuick(key: string) {
  const url = QUICK_PAGE[key]
  if (!url) {
    Taro.showToast({ title: '功能待接入', icon: 'none' })
    return
  }
  Taro.navigateTo({ url })
}

/** 上次购买的商品，复购时原样带回确认页 */
const REORDER_ITEM = {
  id: 'g1',
  title: '农夫山泉 18.9L',
  name: '农夫山泉 天然水 18.9L',
  price: 20,
  qty: 2,
}

/**
 * 复购：不经过选品页，直接把上次的商品写成下单草稿跳确认页。
 * 确认页支持改数量/换地址/选水票，等于「一步回到上次的下单现场」。
 */
function onReorder() {
  const items = [
    {
      id: REORDER_ITEM.id,
      name: REORDER_ITEM.name,
      price: REORDER_ITEM.price,
      qty: REORDER_ITEM.qty,
      cat: '饮用水',
      icon: 'drop',
      tone: 'blue',
    },
  ]
  const total = REORDER_ITEM.price * REORDER_ITEM.qty

  Taro.setStorageSync('qq_order_draft', {
    community: '阳光花园小区',
    station: '阳光花园水站',
    mode: 'delivery',
    items,
    total,
    discount: 0,
    payable: total,
  })

  Taro.navigateTo({ url: '/pages/order-confirm/index' })
}

function onActivity(_key: string) {
  Taro.showToast({ title: '活动页待接入', icon: 'none' })
}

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

  /* 时效标签收进 tab 内部，不再悬浮遮挡 */
  &__fast {
    height: r(18);
    padding: 0 r(5);
    border-radius: r(4);
    background: #fdecea;
    color: #d92d20;
    font-size: r(10);
    line-height: 1;
    display: flex;
    align-items: center;
    font-weight: 500;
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

/* ---------- 优惠活动 ---------- */
.section {
  padding: r(18) r(12) 0;

  &__head {
    display: flex;
    align-items: center;
    gap: r(8);
  }

  &__bar {
    width: r(3);
    height: r(15);
    border-radius: r(2);
    background: var(--p);
  }

  &__title {
    font-size: r(16);
    font-weight: 600;
    color: var(--n900);
  }
}

.acts {
  display: flex;
  gap: r(8);
  margin-top: r(10);
}

.acts__col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: r(8);
}

.act-big {
  position: relative;
  flex-shrink: 0;
  width: r(180);
  height: r(176);
  padding: r(14);
  border-radius: r(12);
  background: var(--p-soft);
  overflow: hidden;

  &__drop {
    position: absolute;
    left: r(18);
    bottom: r(26);
    transform: rotate(-10deg);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: r(4);
  }

  &__title {
    flex: 1;
    min-width: 0;
    font-size: r(14);
    line-height: r(22);
    font-weight: 600;
    color: var(--n900);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__tag {
    flex-shrink: 0;
    height: r(22);
    padding: 0 r(6);
    border-radius: r(11);
    background: #1668f0;
    display: flex;
    align-items: center;
    font-size: r(11);
    color: #ffffff;
    font-weight: 500;
  }

  &__desc {
    display: block;
    margin-top: r(6);
    width: r(110);
    font-size: r(12);
    line-height: 1.75;
    color: var(--n500);

    text {
      display: block;
    }
  }

  &__card {
    position: absolute;
    right: r(14);
    bottom: r(20);
    width: r(88);
    height: r(56);
    padding: r(8);
    border-radius: r(8);
    background: linear-gradient(140deg, #4fa3ff, #1668f0);
    box-shadow: 0 r(8) r(16) r(-4) rgba(22, 119, 255, 0.45);
    transform: rotate(-6deg);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  &__card-top {
    font-size: r(11);
    color: rgba(255, 255, 255, 0.9);
  }

  &__card-num {
    font-size: r(19);
    font-weight: 600;
    font-style: italic;
    letter-spacing: r(1);
    color: #ffffff;
  }
}

.act-sm {
  position: relative;
  flex: 1;
  min-height: r(76);
  padding: r(12);
  border-radius: r(12);
  background: #fdecea;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;

  &--indigo {
    background: #edf0fe;
  }

  &__title {
    display: block;
    padding-right: r(46);
    font-size: r(15);
    line-height: r(22);
    font-weight: 600;
    color: var(--n900);
  }

  &__row {
    display: flex;
    align-items: baseline;
    gap: r(4);
    margin-top: r(4);
  }

  &__money {
    font-size: r(13);
    font-weight: 600;
    color: #d92d20;
  }

  &__desc {
    font-size: r(12);
    color: var(--n500);
  }

  &__ic {
    position: absolute;
    right: r(14);
    top: r(10);
    width: r(34);
    height: r(34);
    border-radius: r(10);
    display: flex;
    align-items: center;
    justify-content: center;

    &--red {
      background: linear-gradient(140deg, #ff8aa0, #f5455c);
      box-shadow: 0 r(6) r(12) r(-3) rgba(245, 69, 92, 0.42);
    }

    &--indigo {
      background: linear-gradient(140deg, #7aa8ff, #3d6dff);
      box-shadow: 0 r(6) r(12) r(-3) rgba(61, 109, 255, 0.42);
      transform: rotate(8deg);
    }
  }
}

.act--tap {
  opacity: 0.88;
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
