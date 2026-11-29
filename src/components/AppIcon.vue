<!--
  图标组件
  小程序 wxml 不支持 svg 标签，这里把矢量路径转成 data-URI 交给 image 组件渲染，
  好处是无需字体文件、无需多倍图，颜色与描边可通过 props 动态控制。
-->
<template>
  <image class="app-icon" :src="src" :style="boxStyle" mode="aspectFit" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Taro from '@tarojs/taro'

/** 设计稿基于 393 宽，转 rpx */
const RATIO = 750 / 393

interface Props {
  name: IconName
  /** 设计稿 px */
  size?: number
  color?: string
  stroke?: number
}

const props = withDefaults(defineProps<Props>(), {
  size: 20,
  color: '#0F172A',
  stroke: 1.7,
})

type IconName =
  | 'drop' | 'truck' | 'store' | 'pin' | 'bell' | 'ticket' | 'recycle'
  | 'coupon' | 'clock' | 'gift' | 'chevd' | 'chev' | 'home' | 'list'
  | 'user' | 'box' | 'percent' | 'doc' | 'headset' | 'shield' | 'close' | 'check' | 'phone' | 'barrel' | 'back' | 'cart' | 'minus' | 'plus' | 'plusc' | 'wechat' | 'wallet'

const PATHS: Record<IconName, string> = {
  drop: '<path d="M12 3.5s-6.5 7.2-6.5 11a6.5 6.5 0 0 0 13 0c0-3.8-6.5-11-6.5-11z"/>',
  truck:
    '<path d="M3 7h10v9H3z"/><path d="M13 11h4l3 3v2h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  store:
    '<path d="M4 9.5V19h16V9.5"/><path d="M3 9.5 5.5 4h13L21 9.5a3 3 0 0 1-5.4 1.8 3 3 0 0 1-5.4 0A3 3 0 0 1 3 9.5z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/>',
  bell: '<path d="M6 17V10a6 6 0 0 1 12 0v7l1.5 2h-15L6 17z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  ticket:
    '<path d="M4 9V7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V9a3 3 0 0 0 0 6v1.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V15a3 3 0 0 0 0-6z"/><path d="M12 8.5v7" stroke-dasharray="1.5 2.5"/>',
  recycle:
    '<path d="M4.2 11.2A8 8 0 0 1 17.4 5.6"/><path d="M17.6 2.9v3.2h-3.2"/><path d="M19.8 12.8A8 8 0 0 1 6.6 18.4"/><path d="M6.4 21.1v-3.2h3.2"/>',
  coupon:
    '<path d="M4 9V7.6c0-.9.7-1.6 1.6-1.6h12.8c.9 0 1.6.7 1.6 1.6V9a3 3 0 0 0 0 6v1.4c0 .9-.7 1.6-1.6 1.6H5.6c-.9 0-1.6-.7-1.6-1.6V15a3 3 0 0 0 0-6z"/><path d="M9.6 14.4 14.4 9.6"/><circle cx="9.9" cy="9.9" r="1.45"/><circle cx="14.1" cy="14.1" r="1.45"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>',
  gift:
    '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9S10.5 4 8 4a2 2 0 0 0 0 5h4zM12 9s1.5-5 4-5a2 2 0 0 1 0 5h-4z"/>',
  chevd: '<path d="M6.5 9.5l5.5 5.5 5.5-5.5"/>',
  chev: '<path d="M9.5 6l6 6-6 6"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5z"/>',
  list: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8.5h6M9 12.5h6M9 16.5h3"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  box: '<path d="M12 3 4 7v10l8 4 8-4V7l-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
  percent:
    '<circle cx="8" cy="8" r="2.2"/><circle cx="16" cy="16" r="2.2"/><path d="M18 6 6 18"/>',
  doc: '<path d="M6 3.5h8L19 8v12.5H6z"/><path d="M13.5 3.5V8H19"/><path d="M9.5 12.5h6M9.5 16h4"/>',
  headset:
    '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="6" rx="1.5"/><rect x="17.5" y="13" width="4" height="6" rx="1.5"/><path d="M20 19v.5a2.5 2.5 0 0 1-2.5 2.5H13"/>',
  shield:
    '<path d="M12 3.5 19 6v6c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5V6l7-2.5z"/><path d="M9.5 11.5l1.8 1.8 3.4-3.4"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  check: '<path d="M5 12.5l4.6 4.6L19 7.2"/>',
  back: '<path d="M14.6 6l-6 6 6 6"/>',
  cart:
    '<path d="M3 4h2l2.2 10.6h9.4L19 7H6"/><circle cx="9.2" cy="18.4" r="1.4"/><circle cx="16.8" cy="18.4" r="1.4"/>',
  minus: '<path d="M6 12h12"/>',
  plus: '<path d="M12 5.6v12.8M5.6 12h12.8"/>',
  plusc: '<circle cx="12" cy="12" r="8.8"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
  wechat:
    '<path d="M9.4 4.5C5.8 4.5 3 6.8 3 9.7c0 1.6.9 3.1 2.4 4.1l-.7 2.1 2.3-1.2c.6.2 1.3.2 2 .2"/><path d="M20.8 12.8c0-2.4-2.4-4.4-5.4-4.4s-5.4 2-5.4 4.4 2.4 4.4 5.4 4.4c.7 0 1.3-.1 1.9-.3l2 .9-.6-1.8c1.3-.8 2.1-2 2.1-3.2z"/>',
  wallet:
    '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18"/><circle cx="16.5" cy="14.8" r="1.1"/>',
  phone:
    '<path d="M6 4h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
  barrel:
    '<path d="M5.2 5.8h13.6l-1.4 14.4H6.6z"/><path d="M7.6 5.8V3.9a4.4 4.4 0 0 1 8.8 0v1.9"/>',
}

const src = computed(() => {
  const body = PATHS[props.name] ?? ''
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ` +
    `stroke="${props.color}" stroke-width="${props.stroke}" stroke-linecap="round" stroke-linejoin="round">` +
    `${body}<\/svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
})

const boxStyle = computed(() => {
  // 动态 style 里的 rpx 浏览器不识别，必须交给 Taro 做单位转换
  const v = Taro.pxTransform(Math.round(props.size * RATIO))
  return { width: v, height: v }
})
</script>

<style>
.app-icon {
  display: block;
  flex-shrink: 0;
}
</style>
