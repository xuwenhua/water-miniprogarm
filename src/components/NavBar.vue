<!-- 二级页面通用导航：返回 + 标题，滚动时吸顶 -->
<template>
  <view class="nav" :style="'padding-top:' + statusBarHeight + 'px'">
    <view class="nav__bar" :style="'height:' + navBarHeight + 'px'">
      <view class="nav__back" hover-class="nav__back--tap" @tap="onBack">
        <AppIcon name="back" :size="22" color="#334155" :stroke="1.9" />
      </view>
      <text class="nav__t">{{ title }}</text>
      <view class="nav__right"><slot /></view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro from '@tarojs/taro'

import AppIcon from './AppIcon.vue'
import { getNavLayout } from '../utils/layout'

defineProps<{ title: string }>()

const { statusBarHeight, navBarHeight } = getNavLayout()

function onBack() {
  Taro.navigateBack().catch(() => Taro.reLaunch({ url: '/pages/mine/index' }))
}
</script>

<style lang="scss">
@use '../styles/var.scss' as *;

.nav {
  position: sticky;
  top: 0;
  z-index: 10;
  background: #ffffff;

  &__bar {
    display: flex;
    align-items: center;
    gap: r(6);
    padding-left: r(8);
    /* 右侧给系统胶囊留位，标题才不会压在胶囊下面 */
    padding-right: r(95);
  }

  &__back {
    width: r(32);
    height: r(32);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;

    &--tap {
      opacity: 0.6;
    }
  }

  &__t {
    flex: 1;
    min-width: 0;
    font-size: r(17);
    font-weight: 600;
    color: var(--n900);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__right {
    flex: none;
  }
}
</style>
