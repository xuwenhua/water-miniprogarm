<template>
  <view class="page">
    <NavBar title="优惠券" />

    <view class="body">
      <view class="hd">
        <text class="hd__n num">{{ usable.length }}</text>
        <text class="hd__t">张可用</text>
        <text v-if="soonCount" class="hd__warn">· {{ soonCount }} 张 30 天内到期</text>
      </view>

      <view
        v-for="c in sorted"
        :key="c.id"
        class="cp"
        :class="{ 'cp--off': isOff(c) }"
      >
        <view class="cp__left">
          <text class="cp__amt" :class="{ 'cp__amt--word': c.amount === null }">{{ c.label }}</text>
          <text class="cp__th">{{ c.threshold ? `满 ${c.threshold} 可用` : '无门槛' }}</text>
        </view>

        <view class="cp__main">
          <view class="cp__row">
            <text class="cp__title">{{ c.title }}</text>
            <text class="cp__type">{{ c.type }}</text>
          </view>
          <text class="cp__scope">{{ c.scope }}</text>
          <text v-if="c.used" class="cp__exp cp__exp--off">{{ c.usedAt }} 已使用</text>
          <text v-else class="cp__exp" :class="{ 'cp__exp--warn': daysLeft(c.expire) <= 30 }">
            {{ daysLeft(c.expire) <= 30 ? `仅剩 ${daysLeft(c.expire)} 天` : `有效期至 ${c.expire}` }}
          </text>
        </view>
      </view>

      <view class="tips">
        <text class="tips__i">· 同一订单限用一张券，优惠券不与水票抵扣叠加</text>
        <text class="tips__i">· 券按到期时间先后推荐，过期后自动失效，不可补发</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import NavBar from '../../components/NavBar.vue'
import { COUPONS, daysLeft, expired, type Coupon } from '../../mock/account'

const isOff = (c: Coupon) => Boolean(c.used) || expired(c.expire)

/** 可用在前，其次按到期时间升序：快过期的先提醒 */
const sorted = computed(() =>
  [...COUPONS].sort((a, b) => {
    const ao = isOff(a) ? 1 : 0
    const bo = isOff(b) ? 1 : 0
    if (ao !== bo) return ao - bo
    return a.expire.localeCompare(b.expire)
  }),
)

const usable = computed(() => COUPONS.filter((c) => !isOff(c)))

const soonCount = computed(
  () => usable.value.filter((c) => daysLeft(c.expire) <= 30).length,
)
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
