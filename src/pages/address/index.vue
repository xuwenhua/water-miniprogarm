<template>
  <view class="addr-page">
    <view class="nav" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="nav__bar" :style="'height:' + navBarHeight + 'px'">
        <view class="nav__back" hover-class="nav__back--tap" @tap="goBack">
          <AppIcon name="back" :size="22" color="#334155" :stroke="1.9" />
        </view>
        <text class="nav__t">{{ isSelect ? '选择收货地址' : '收货地址' }}</text>
      </view>
    </view>

    <view class="list">
      <view
        v-for="a in list"
        :key="a.id"
        class="addr"
        :class="{ 'addr--pickable': isSelect && a.inRange }"
        :hover-class="isSelect && a.inRange ? 'addr--tap' : 'none'"
        @tap="onPick(a)"
      >
        <view class="addr__hd">
          <text class="addr__name">{{ a.name }}</text>
          <text class="addr__phone">{{ a.phone }}</text>
          <text v-if="a.isDefault" class="tg tg--p addr__def">默认</text>
        </view>

        <text class="addr__txt">{{ a.detail }}</text>

        <view class="addr__tags">
          <text class="tg tg--gray">{{ a.floor }} 楼</text>
          <text class="tg" :class="a.hasLift ? 'tg--gray' : 'tg--warn'">
            {{ a.hasLift ? '有电梯' : '无电梯 +1 元/桶' }}
          </text>
          <text class="tg" :class="a.tag === '家' ? 'tg--acc' : 'tg--p'">{{ a.tag }}</text>
        </view>

        <view v-if="!a.inRange" class="warnbox">
          <AppIcon name="pin" :size="16" color="#B45309" :stroke="1.5" />
          <text class="warnbox__t">该地址不在「{{ STATION }}」配送范围内，下单前需切换网点</text>
        </view>

        <view class="addr__foot">
          <text v-if="!a.inRange" class="addr__blocked">超出配送范围，不可设为默认</text>
          <view
            v-else-if="!a.isDefault"
            class="addr__set"
            hover-class="addr__set--tap"
            :hover-stay-time="60"
            @tap="setDefault(a)"
          >
            <text>设为默认</text>
          </view>

          <view class="addr__ops">
            <text class="addr__op" @tap="onEdit(a)">编辑</text>
            <view class="addr__sep" />
            <text class="addr__op addr__op--danger" @tap="onDelete(a)">删除</text>
          </view>
        </view>
      </view>

      <view v-if="!list.length" class="empty">
        <view class="empty__ic">
          <AppIcon name="pin" :size="28" color="#94A3B8" :stroke="1.7" />
        </view>
        <text class="empty__t">还没有收货地址</text>
        <text class="empty__d">添加后下单可直接选用，不用每次重填</text>
      </view>

      <text v-if="list.length" class="list__tip">最多保存 {{ MAX }} 个地址，默认地址下单时优先使用</text>
      <view class="safe-pad" />
    </view>

    <view class="bar">
      <view class="bar__inner">
        <view class="bar__btn" hover-class="bar__btn--tap" @tap="onAdd">
          <AppIcon name="plus" :size="18" color="#FFFFFF" :stroke="2.2" />
          <text>新增收货地址</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Taro, { useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { ADDRESSES, type Address } from '../../mock/address'

const { statusBarHeight, navBarHeight } = getNavLayout()

const STATION = '阳光花园水站'
const MAX = 20

/** 从确认订单页带 select=1 进来时，点卡片即选中并返回 */
const router = useRouter()
const isSelect = router.params?.select === '1' 

/**
 * 本地副本：设为默认、删除都就地改，不用重新拉数据。
 * 接后端时把这里换成请求，并把 onDelete / setDefault 改成先调接口再改本地。
 */
const list = ref<Address[]>(ADDRESSES.map((a) => ({ ...a })))

function onPick(a: Address) {
  if (!isSelect) return
  if (!a.inRange) {
    Taro.showToast({ title: '该地址超出配送范围', icon: 'none' })
    return
  }
  Taro.setStorageSync('qq_addr_pick', { ...a })
  Taro.navigateBack().catch(() => {})
}

function goBack() {
  Taro.navigateBack().catch(() => Taro.reLaunch({ url: '/pages/mine/index' }))
}

function setDefault(a: Address) {
  if (!a.inRange) {
    Taro.showToast({ title: '超出配送范围，无法设为默认', icon: 'none' })
    return
  }
  if (a.isDefault) return
  list.value.forEach((x) => {
    x.isDefault = x.id === a.id
  })
  Taro.showToast({ title: '已设为默认地址', icon: 'none' })
}

function onEdit(a: Address) {
  Taro.showToast({ title: `编辑「${a.name}」待接入`, icon: 'none' })
}

function onDelete(a: Address) {
  Taro.showModal({
    title: '删除地址',
    content: `确定删除「${a.name} ${a.detail}」？删除后不可恢复。`,
    confirmText: '删除',
    confirmColor: '#D92D20',
    cancelText: '取消',
  })
    .then((res) => {
      if (!res.confirm) return
      const idx = list.value.findIndex((x) => x.id === a.id)
      if (idx < 0) return
      const wasDefault = list.value[idx].isDefault
      list.value.splice(idx, 1)
      // 删掉默认地址后自动把范围内第一条顶上去，避免出现"没有默认地址"的中间态
      if (wasDefault && list.value.length) {
        const next = list.value.find((x) => x.inRange) || list.value[0]
        next.isDefault = true
      }
      Taro.showToast({ title: '已删除', icon: 'none' })
    })
    .catch(() => {})
}

function onAdd() {
  Taro.showToast({ title: '新增地址页开发中', icon: 'none' })
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.addr-page {
  min-height: 100vh;
  background: var(--bg);
}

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
    font-size: r(17);
    font-weight: 600;
    color: var(--n900);
  }
}

.list {
  padding: r(12) r(16) 0;
}

.addr {
  padding: r(14);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }

  &--tap {
    background: #f8fbff;
  }

  &__hd {
    display: flex;
    align-items: center;
    gap: r(8);
  }

  &__name {
    font-size: r(15);
    font-weight: 500;
    color: var(--n900);
  }

  &__phone {
    font-size: r(12);
    color: var(--n500);
    font-variant-numeric: tabular-nums;
  }

  &__def {
    margin-left: auto;
  }

  &__txt {
    display: block;
    margin-top: r(8);
    font-size: r(13);
    line-height: 1.65;
    color: var(--n700);
  }

  &__tags {
    display: flex;
    align-items: center;
    gap: r(6);
    margin-top: r(8);
    flex-wrap: wrap;
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: r(8);
    margin-top: r(12);
    padding-top: r(12);
    border-top: 1rpx solid var(--line);
  }

  /* 未默认：主动作做成按钮，和右侧次要操作拉开层级 */
  &__set {
    flex: none;
    height: r(28);
    padding: 0 r(12);
    border-radius: r(14);
    border: 1rpx solid #c7dbfb;
    background: #ffffff;
    display: flex;
    align-items: center;
    font-size: r(11);
    font-weight: 500;
    color: var(--p);

    &--tap {
      background: var(--p-soft);
    }
  }

  &__blocked {
    flex: 1;
    min-width: 0;
    font-size: r(12);
    line-height: 1.5;
    color: var(--n400);
  }

  &__ops {
    display: flex;
    align-items: center;
    gap: r(12);
    margin-left: auto;
    flex: none;
  }

  &__op {
    min-height: r(36);
    display: flex;
    align-items: center;
    font-size: r(12);
    color: var(--n500);

    &--danger {
      color: #d92d20;
    }
  }

  /* 两个操作之间给一条细线，避免"灰字+红字"并排显得散 */
  &__sep {
    width: 1rpx;
    height: r(11);
    background: #e2e8f0;
  }
}

/* 标签：与设计稿一致，信息用文字 + 中性底色，不靠颜色区分身份 */
.tg {
  display: inline-flex;
  align-items: center;
  height: r(20);
  padding: 0 r(6);
  border-radius: r(4);
  font-size: r(11);
  font-weight: 500;
  flex: none;

  &--gray {
    background: var(--bg);
    color: var(--n500);
  }

  &--warn {
    background: #fdf3e4;
    color: #b45309;
  }

  &--acc {
    background: #e4f5f2;
    color: #0e9384;
  }

  &--p {
    background: #eaf2fe;
    color: #0f62d6;
  }
}

.warnbox {
  display: flex;
  align-items: flex-start;
  gap: r(6);
  margin-top: r(10);
  padding: r(10) r(12);
  border-radius: r(10);
  background: #fdf3e4;

  &__t {
    flex: 1;
    min-width: 0;
    font-size: r(12);
    line-height: 1.65;
    color: #7c3d06;
  }
}

.list__tip {
  display: block;
  padding: r(12) 0 r(2);
  text-align: center;
  font-size: r(11);
  color: var(--n400);
}

.empty {
  padding: r(56) r(16) r(24);
  text-align: center;

  &__ic {
    width: r(60);
    height: r(60);
    margin: 0 auto;
    border-radius: r(30);
    background: #eef2f7;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__t {
    display: block;
    margin-top: r(12);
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
}

/* 给固定底栏留位：height 用 rpx，安全区用 margin（margin 不参与 border-box 计算） */
.safe-pad {
  height: r(96);
  margin-bottom: constant(safe-area-inset-bottom);
  margin-bottom: env(safe-area-inset-bottom);
}

.bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  background: #ffffff;
  border-top: 1rpx solid var(--line);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__inner {
    padding: r(10) r(16);
  }

  &__btn {
    height: r(46);
    border-radius: r(23);
    background: var(--p);
    color: #ffffff;
    font-size: r(16);
    font-weight: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: r(6);

    &--tap {
      background: #0a55be;
    }
  }
}
</style>
