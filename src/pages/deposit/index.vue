<template>
  <view class="page">
    <NavBar title="押桶押金中心" />

    <view class="body">
      <view class="card sum">
        <view class="sum__i">
          <text class="sum__v num sum__v--acc">{{ deposit.count }}</text>
          <text class="sum__k">当前押桶</text>
        </view>
        <view class="sum__i">
          <text class="sum__v num">¥{{ deposit.total }}</text>
          <text class="sum__k">押金总额</text>
        </view>
        <view class="sum__i">
          <text class="sum__v num" :class="deposit.owe > 0 ? 'sum__v--warn' : ''">
            {{ deposit.owe }}
          </text>
          <text class="sum__k">欠桶</text>
        </view>
      </view>

      <view class="card card--pad">
        <view class="rule">
          <AppIcon name="barrel" :size="18" color="#0E9384" :stroke="1.5" />
          <text class="rule__t">
            押金 ¥{{ deposit.unit }}/桶，退桶验收无误后 1–3 个工作日原路退回
          </text>
        </view>
        <view class="ghost" hover-class="ghost--tap" @tap="onReturnBarrel">
          <text>申请退桶退押金</text>
        </view>
      </view>

      <view class="card card--pad">
        <text class="sec__t">押桶记录</text>
        <view v-for="l in logs" :key="l.id" class="log">
          <view class="log__main">
            <text class="log__d">{{ l.date }} {{ l.desc }}</text>
            <text class="log__o num">订单 {{ l.order }}</text>
          </view>
          <text class="log__v num" :class="{ 'log__v--on': l.delta > 0 }">{{ deltaText(l) }}</text>
        </view>
      </view>

      <view class="tips">
        <text class="tips__i">· 空桶属于循环资产，签收时配送员会核对「送满桶 / 收空桶」数量</text>
        <text class="tips__i">· 欠桶会在下次下单时提示补齐，逾期未还按押金标准扣款</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'
import { DEPOSIT, DEPOSIT_LOGS, type DepositLog } from '../../mock/account'

const deposit = DEPOSIT
const logs = DEPOSIT_LOGS

function deltaText(l: DepositLog) {
  if (!l.delta) return '押桶不变'
  return `押桶 +${l.delta} · ¥${l.fee}`
}

function onReturnBarrel() {
  if (!deposit.count) {
    Taro.showToast({ title: '当前没有在租的空桶', icon: 'none' })
    return
  }
  Taro.showModal({
    title: '申请退桶',
    content: `将回收 ${deposit.count} 个空桶，押金 ¥${deposit.total} 在验收无误后 1–3 个工作日原路退回。`,
    confirmText: '提交申请',
    confirmColor: '#0E9384',
    cancelText: '再想想',
  })
    .then((res) => {
      if (res.confirm) Taro.showToast({ title: '已提交，配送员将上门回收', icon: 'none' })
    })
    .catch(() => {})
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
  display: flex;
  padding: r(16) 0;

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

    &--warn {
      color: #d92d20;
    }
  }

  &__k {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    color: var(--n500);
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

  &:last-child {
    padding-bottom: 0;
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
    font-size: r(11);
    color: var(--n500);

    &--on {
      color: #b45309;
      font-weight: 500;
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
