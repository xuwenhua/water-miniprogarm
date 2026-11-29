<template>
  <view class="page">
    <NavBar title="储值余额" />

    <view class="body">
      <view class="card bal">
        <text class="bal__k">储值余额（元）</text>
        <text class="bal__v num">{{ wallet.balance.toFixed(2) }}</text>
        <text class="bal__sub">
          本金 ¥{{ wallet.principal.toFixed(2) }} + 赠送 ¥{{ wallet.gift.toFixed(2) }}
        </text>
        <view class="bal__line" />
        <text class="bal__note">赠送金额不可提现、不可开票；退款优先退回赠送部分</text>
      </view>

      <view class="card">
        <view class="sec">
          <text class="sec__t">充值活动</text>
          <text class="sec__d">充得多送得多，赠送以水票形式发放</text>
        </view>
        <view class="plans">
          <view
            v-for="p in plans"
            :key="p.amount"
            class="plan"
            :class="{ 'plan--on': picked === p.amount }"
            hover-class="plan--tap"
            :hover-stay-time="60"
            @tap="picked = p.amount"
          >
            <text v-if="p.hot" class="plan__hot">推荐</text>
            <text class="plan__amt num">¥{{ p.amount }}</text>
            <text class="plan__bonus">送 {{ p.bonus }} 桶</text>
          </view>
        </view>

        <view class="payway">
          <AppIcon name="wechat" :size="20" color="#07C160" :stroke="1.6" />
          <text class="payway__t">微信支付</text>
          <text class="payway__v num">¥{{ picked }}</text>
        </view>

        <view class="btn" hover-class="btn--tap" @tap="onRecharge">
          <text>立即充值</text>
        </view>
      </view>

      <view class="tips">
        <text class="tips__i">· 余额仅限「{{ brandName }}」品牌下网点使用，不可跨品牌结算</text>
        <text class="tips__i">· 充值后如需退款，请联系品牌客服 400-820-6611 处理</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import Taro from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import NavBar from '../../components/NavBar.vue'
import { RECHARGE_PLANS, WALLET } from '../../mock/account'
import { brandName, loadBrand } from '../../services/brand'

const wallet = reactive(WALLET)
loadBrand()
const plans = RECHARGE_PLANS
const picked = ref(plans[1].amount)

const bonus = computed(() => plans.find((p) => p.amount === picked.value)?.bonus || 0)

function onRecharge() {
  Taro.showModal({
    title: '确认充值',
    content: `充值 ¥${picked.value}，赠送 ${bonus.value} 桶水票，支付后立即到账。`,
    confirmText: '去支付',
    confirmColor: '#0F62D6',
    cancelText: '取消',
  })
    .then((res) => {
      if (!res.confirm) return
      // 真实流程：Taro.requestPayment({ ... }) 拿后端返回的支付参数，回调成功后再刷新余额
      wallet.balance += picked.value
      wallet.principal += picked.value
      Taro.showToast({ title: `充值成功，赠 ${bonus.value} 桶`, icon: 'none' })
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
  gap: r(8);
  margin-top: r(12);
}

.plan {
  position: relative;
  flex: 1;
  min-width: 0;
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

  &__hot {
    position: absolute;
    top: r(-1);
    right: r(-1);
    height: r(18);
    padding: 0 r(6);
    border-radius: 0 r(12) 0 r(8);
    background: var(--p);
    color: #ffffff;
    font-size: r(11);
    line-height: r(18);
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
