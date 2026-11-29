<template>
  <view class="tabbar">
    <view class="tabbar__bar">
      <view
        v-for="item in TABS"
        :key="item.key"
        class="tabbar__item"
        :class="{ 'tabbar__item--on': active === item.key }"
        hover-class="tabbar__item--tap"
        :hover-stay-time="80"
        @tap="onTap(item)"
      >
        <AppIcon
          :name="item.icon"
          :size="24"
          :color="active === item.key ? '#0F62D6' : '#94A3B8'"
          :stroke="1.7"
        />
        <text>{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro from '@tarojs/taro'

import AppIcon from './AppIcon.vue'

type TabKey = 'home' | 'orders' | 'mine'

interface Props {
  active: TabKey
}

withDefaults(defineProps<Props>(), { active: 'home' })

const TABS: Array<{ key: TabKey; label: string; icon: 'home' | 'list' | 'user'; url: string }> = [
  { key: 'home', label: '首页', icon: 'home', url: '/pages/index/index' },
  { key: 'orders', label: '订单', icon: 'list', url: '/pages/orders/index' },
  { key: 'mine', label: '我的', icon: 'user', url: '/pages/mine/index' },
]

function onTap(item: (typeof TABS)[number]) {
  if (!item.url) {
    Taro.showToast({ title: '页面待开发', icon: 'none' })
    return
  }
  // 未使用原生 tabBar，切换时直接重置页面栈，避免层级越叠越深
  Taro.reLaunch({ url: item.url }).catch(() => {
    Taro.showToast({ title: '页面待开发', icon: 'none' })
  })
}
</script>

<style lang="scss">
@use '../styles/var.scss' as *;

.tabbar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  background: #ffffff;
  border-top: 1rpx solid var(--line);
  /* 只承担安全区；高度由内层决定，避免 border-box 把内容压扁 */
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__bar {
    height: r(52);
    display: flex;
  }

  &__item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: r(3);
    font-size: r(11);
    color: var(--n400);

    &--on {
      color: var(--p);

      text {
        font-weight: 500;
      }
    }

    &--tap {
      opacity: 0.7;
    }
  }
}
</style>
