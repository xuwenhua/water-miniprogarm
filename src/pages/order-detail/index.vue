<template>
  <view class="detail">
    <!-- 浅蓝导航栏 -->
    <view class="nav" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="nav__bar" :style="'height:' + navBarHeight + 'px'">
        <view class="nav__back" @tap="goBack">
          <AppIcon name="back" :size="20" color="#0F172A" :stroke="2" />
        </view>
        <text class="nav__title">订单详情</text>
      </view>
    </view>

    <!-- 未登录：requireSession 失败，不发请求 -->
    <view v-if="needLogin" class="state">
      <view class="state__ic">
        <AppIcon name="user" :size="34" color="#0F62D6" :stroke="1.9" />
      </view>
      <text class="state__t">请先登录</text>
      <text class="state__d">登录后即可查看订单详情</text>
      <view class="state__btn" hover-class="state__btn--tap" @tap="goMine">
        <text>去登录</text>
      </view>
    </view>

    <view v-else-if="loading" class="state">
      <text class="state__t">订单加载中…</text>
    </view>

    <!-- 接口失败：没有 mock 兜底，只能重试 -->
    <view v-else-if="error" class="state">
      <view class="state__ic">
        <AppIcon name="doc" :size="34" color="#0F62D6" :stroke="1.9" />
      </view>
      <text class="state__t">加载失败</text>
      <text class="state__d">{{ error }}</text>
      <view class="state__btn" hover-class="state__btn--tap" @tap="load">
        <text>重试</text>
      </view>
    </view>

    <template v-else-if="order">
      <!-- 状态区 -->
      <view class="status">
        <view class="status__row">
          <text class="status__t">{{ order.stateDesc }}</text>
          <text v-if="order.deliveryTypeDesc" class="status__eta">{{ order.deliveryTypeDesc }}</text>
        </view>
        <text class="status__d">{{ statusSub }}</text>

        <view class="steps">
          <view v-for="i in 4" :key="i" class="steps__s" :class="{ 'steps__s--on': i <= stepDone }" />
        </view>
        <view class="steps__labels">
          <text v-for="(lb, i) in stepLabels" :key="lb" :class="{ 'steps__lb--on': i + 1 <= stepDone }">
            {{ lb }}
          </text>
        </view>
      </view>

      <view class="body">
        <!-- 配送员 -->
        <view v-if="order.deliverymanName || order.deliverymanPhone" class="card courier">
          <view class="courier__av">
            <AppIcon name="truck" :size="22" color="#B45309" :stroke="1.8" />
          </view>
          <view class="courier__main">
            <text class="courier__name">配送员 {{ order.deliverymanName || '' }}</text>
            <text class="courier__info">{{ order.deliverymanPhone || '暂无联系电话' }}</text>
          </view>
          <view
            v-if="order.deliverymanPhone"
            class="courier__call"
            hover-class="courier__call--tap"
            @tap="callCourier"
          >
            <AppIcon name="phone" :size="16" color="#0F62D6" :stroke="1.8" />
          </view>
        </view>

        <!-- 操作记录：后端 operations 是权威履约记录，联调数据里是空数组 -->
        <view class="card">
          <text class="card__t">履约进度</text>
          <view v-if="!operations.length" class="tl__empty">暂无操作记录</view>
          <view v-else class="tl">
            <view v-for="(s, i) in operations" :key="i" class="tl__i tl__i--done">
              <view class="tl__dot" />
              <text class="tl__t">{{ s.title }}</text>
              <text class="tl__d">{{ s.desc }}</text>
            </view>
          </view>
        </view>

        <!-- 商品与费用 -->
        <view class="card">
          <view class="card__hd">
            <text class="card__t">{{ order.pointName }}</text>
            <text class="card__sub">{{ order.deliveryModeDesc }}</text>
          </view>
          <view v-for="(it, i) in order.items" :key="i" class="goods">
            <image v-if="it.goodsImg" class="goods__img" :src="it.goodsImg" mode="aspectFill" />
            <view v-else class="goods__ic">
              <AppIcon name="drop" :size="21" color="#1668F0" :stroke="1.8" />
            </view>
            <view class="goods__main">
              <text class="goods__n">{{ it.goodsName }}</text>
              <text class="goods__p">
                ¥{{ money(it.unitPrice) }} × {{ it.quantity }}{{ it.specName ? ' · ' + it.specName : '' }}
              </text>
            </view>
            <text class="goods__sum">¥{{ money(Number(it.unitPrice) * Number(it.quantity)) }}</text>
          </view>

          <view class="sums">
            <view class="sums__row">
              <text class="sums__k">商品金额</text>
              <text class="sums__v">¥{{ money(order.goodsAmount) }}</text>
            </view>
            <view class="sums__row">
              <text class="sums__k">配送费</text>
              <text class="sums__v">¥{{ money(order.deliveryFee) }}</text>
            </view>
            <view class="sums__row">
              <text class="sums__k">上楼费</text>
              <text class="sums__v">¥{{ money(order.upstairsFee) }}</text>
            </view>
            <view class="sums__row">
              <text class="sums__k">押桶金额</text>
              <text class="sums__v">¥{{ money(order.depositAmount) }}</text>
            </view>
            <view class="sums__row">
              <text class="sums__k">优惠券抵扣</text>
              <text class="sums__v" :class="{ 'sums__v--cut': Number(order.couponAmount) > 0 }">
                {{ Number(order.couponAmount) > 0 ? '-' : '' }}¥{{ money(order.couponAmount) }}
              </text>
            </view>
            <view class="sums__row">
              <text class="sums__k">水票核销</text>
              <text class="sums__v">{{ Number(order.ticketTimes) || 0 }} 次</text>
            </view>
            <view class="sums__row">
              <text class="sums__k">优惠合计</text>
              <text class="sums__v" :class="{ 'sums__v--cut': Number(order.discountAmount) > 0 }">
                {{ Number(order.discountAmount) > 0 ? '-' : '' }}¥{{ money(order.discountAmount) }}
              </text>
            </view>
          </view>
          <view class="total">
            <text class="total__k">{{ order.payMethodDesc ? order.payMethodDesc + ' · 实付' : '实付' }}</text>
            <text class="total__v">¥{{ money(order.actualAmount) }}</text>
          </view>
        </view>

        <!-- 收货信息 -->
        <view class="card">
          <text class="card__t">收货信息</text>
          <view class="meta">
            <view class="meta__row">
              <text class="meta__k">收货人</text>
              <text class="meta__v">{{ order.contactName || '—' }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">联系电话</text>
              <text class="meta__v">{{ order.contactPhone || '—' }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">收货地址</text>
              <text class="meta__v">{{ order.address || '—' }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">配送方式</text>
              <text class="meta__v">{{ deliveryText }}</text>
            </view>
            <view v-if="order.appointmentTime" class="meta__row">
              <text class="meta__k">预约送达</text>
              <text class="meta__v">{{ fmtTime(order.appointmentTime) }}</text>
            </view>
            <view v-if="order.userRemark" class="meta__row">
              <text class="meta__k">订单备注</text>
              <text class="meta__v">{{ order.userRemark }}</text>
            </view>
            <view v-if="order.cancelReason" class="meta__row">
              <text class="meta__k">取消原因</text>
              <text class="meta__v">{{ order.cancelReason }}</text>
            </view>
          </view>
        </view>

        <!-- 订单信息 -->
        <view class="card">
          <text class="card__t">订单信息</text>
          <view class="meta">
            <view class="meta__row">
              <text class="meta__k">订单编号</text>
              <text class="meta__v">{{ order.orderNo }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">支付方式</text>
              <text class="meta__v">{{ order.payMethodDesc || '—' }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">支付状态</text>
              <text class="meta__v">{{ payStateText }}</text>
            </view>
            <view class="meta__row">
              <text class="meta__k">下单时间</text>
              <text class="meta__v">{{ fmtTime(order.createTime) }}</text>
            </view>
            <view v-if="order.payTime" class="meta__row">
              <text class="meta__k">支付时间</text>
              <text class="meta__v">{{ fmtTime(order.payTime) }}</text>
            </view>
            <view v-if="order.finishTime" class="meta__row">
              <text class="meta__k">完成时间</text>
              <text class="meta__v">{{ fmtTime(order.finishTime) }}</text>
            </view>
          </view>
        </view>

        <view class="safe-pad" />
      </view>

      <!-- 底部操作 -->
      <view v-if="buttons.length" class="bar">
        <view class="bar__inner">
          <view
            v-for="b in buttons"
            :key="b.key"
            class="bar__btn"
            :class="b.primary ? 'bar__btn--primary' : 'bar__btn--ghost'"
            hover-class="bar__btn--tap"
            @tap="onAction(b.key)"
          >
            <text>{{ b.label }}</text>
          </view>
        </view>
      </view>
    </template>

    <!-- 支付方式弹层 -->
    <view v-if="showPay" class="mask" @tap="closePay" />
    <view v-if="showPay" class="sheet">
      <view class="sheet__hd">
        <view class="sheet__handle" />
        <text class="sheet__t">选择支付方式</text>
        <view class="sheet__close" hover-class="sheet__close--tap" @tap="closePay">
          <AppIcon name="close" :size="15" color="#475569" :stroke="2.1" />
        </view>
      </view>
      <view class="sheet__body">
        <text class="sheet__amt">应付 ¥{{ payAmount }}</text>
        <view class="payopt" hover-class="payopt--tap" @tap="payByWechat">
          <view class="payopt__ic payopt__ic--wx">
            <AppIcon name="wechat" :size="18" color="#07C160" :stroke="1.8" />
          </view>
          <view class="payopt__main">
            <text class="payopt__t">微信支付</text>
            <text class="payopt__s">调起微信完成付款</text>
          </view>
        </view>
        <view class="payopt" hover-class="payopt--tap" @tap="payByBalance">
          <view class="payopt__ic">
            <AppIcon name="wallet" :size="18" color="#0F62D6" :stroke="1.8" />
          </view>
          <view class="payopt__main">
            <text class="payopt__t">余额支付</text>
            <text class="payopt__s">扣减网点账户余额</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 评价弹层 -->
    <view v-if="showEval" class="mask" @tap="closeEval" />
    <view v-if="showEval" class="sheet">
      <view class="sheet__hd">
        <view class="sheet__handle" />
        <text class="sheet__t">评价订单</text>
        <view class="sheet__close" hover-class="sheet__close--tap" @tap="closeEval">
          <AppIcon name="close" :size="15" color="#475569" :stroke="2.1" />
        </view>
      </view>
      <view class="sheet__body">
        <view class="stars">
          <text
            v-for="n in 5"
            :key="n"
            class="star"
            :class="{ 'star--on': n <= evalScore }"
            @tap="evalScore = n"
          >
            ★
          </text>
          <text class="stars__v">{{ evalScore }} 分</text>
        </view>
        <textarea
          v-model="evalContent"
          class="eval__ta"
          maxlength="500"
          placeholder="说说本次配送体验（选填，500 字以内）"
          placeholder-class="eval__ph"
        />
        <text class="eval__cnt">{{ evalContent.length }}/500</text>
        <view
          class="sheet__btn"
          :class="{ 'sheet__btn--off': evalSubmitting }"
          hover-class="sheet__btn--tap"
          @tap="submitEval"
        >
          <text>{{ evalSubmitting ? '提交中…' : '提交评价' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro, { useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { brandHotline, loadBrand } from '../../services/brand'
import { requireSession } from '../../services/auth'
import {
  cancelOrder,
  createOrderWxPay,
  evaluateOrder,
  getOrderDetail,
  payOrderByBalance,
  queryOrderPayStatus,
  type OrderDetail,
} from '../../services/api'

const { statusBarHeight, navBarHeight } = getNavLayout()

/** 品牌客服电话没配时的回退值（唯一的硬编码号码） */
const FALLBACK_HOTLINE = '4008206611'

const router = useRouter()
/** 列表传进来的是订单ID（不是订单号），详情接口只认它 */
const orderId = String(router.params?.id || '')

const order = ref<OrderDetail | null>(null)
const loading = ref(true)
const error = ref('')
const needLogin = ref(false)

/* ---------------- 展示辅助 ---------------- */

/** 后端金额是 BigDecimal，可能以字符串下发，统一转数字再格式化 */
function money(v: unknown) {
  return (Number(v) || 0).toFixed(2)
}

/** 后端时间可能是 'yyyy-MM-dd HH:mm:ss' 或 ISO 字符串，统一显示到分钟 */
function fmtTime(v?: string | null) {
  if (!v) return ''
  const s = String(v).replace('T', ' ')
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s) ? s.slice(0, 16) : s
}

const PAY_STATE_TEXT: Record<string, string> = {
  '0': '未支付',
  '1': '已支付',
  '2': '已退款',
}

const payStateText = computed(() => PAY_STATE_TEXT[order.value?.payState || ''] || '—')

const deliveryText = computed(() => {
  const o = order.value
  if (!o) return '—'
  return [o.deliveryTypeDesc, o.deliveryModeDesc].filter(Boolean).join(' · ') || '—'
})

/**
 * 状态区副标题。
 * 后端没有「进度文案」字段（mock 里的 desc / eta 都去掉了），这里只按 state 给一句固定说明，
 * 真正的履约时间以 operations 为准。
 */
const statusSub = computed(() => {
  const o = order.value
  if (!o) return ''
  switch (o.state) {
    case '0':
      return '订单尚未支付，请尽快完成付款'
    case '1':
      return '已支付，等待网点接单'
    case '2':
      return '网点正在备货'
    case '3':
      return o.deliverymanName ? `配送员 ${o.deliverymanName} 正在配送` : '订单正在配送中'
    case '4':
      return '订单已完成'
    case '5':
      return o.cancelReason ? `订单已取消：${o.cancelReason}` : '订单已取消'
    case '6':
      return '退款处理中'
    case '7':
      return '订单已退款'
    default:
      return ''
  }
})

/**
 * 顶部 4 段进度条：后端没有进度字段，只能按 state 推导。
 * 自取订单没有「配送中 / 已送达」，换成备货 / 自取口径。
 */
const stepLabels = computed(() =>
  order.value?.deliveryMode === '2'
    ? ['已支付', '已接单', '备货中', '已自取']
    : ['已支付', '已接单', '配送中', '已送达'],
)

const stepDone = computed(() => {
  switch (order.value?.state) {
    case '1':
      return 1
    case '2':
      return 2
    case '3':
      return 3
    case '4':
      return 4
    default:
      // 0 待支付、5 已取消、6 退款中、7 已退款都不点亮
      return 0
  }
})

const OP_LABEL: Record<string, string> = {
  CREATE: '已下单',
  PAY: '已支付',
  ACCEPT: '商家已接单',
  DELIVER: '开始配送',
  FINISH: '订单完成',
  CANCEL: '订单取消',
  REFUND: '退款',
}

const OPERATOR_LABEL: Record<string, string> = {
  '1': '用户',
  '2': '商家',
  '3': '平台',
  '4': '系统',
  '5': '配送员',
}

const operations = computed(() =>
  (order.value?.operations || []).map((op) => {
    const who = op.operatorName || OPERATOR_LABEL[op.operatorType || ''] || ''
    return {
      title: OP_LABEL[op.operationType] || op.operationType,
      desc: [fmtTime(op.createTime), who, op.remark].filter(Boolean).join(' · '),
    }
  }),
)

/* ---------------- 数据加载 ---------------- */

async function load() {
  if (!orderId) {
    order.value = null
    error.value = '缺少订单参数'
    loading.value = false
    return
  }
  // 首次加载才整页显示加载中；支付 / 取消后的刷新直接原地更新，避免闪烁
  const first = !order.value
  if (first) loading.value = true
  error.value = ''

  const data = await getOrderDetail(orderId)
  if (!data) {
    // requestOrNull 返回 null 即失败：没有 mock 兜底
    if (first) {
      order.value = null
      error.value = '订单详情加载失败，请稍后重试'
    } else {
      Taro.showToast({ title: '刷新失败，请重试', icon: 'none' })
    }
  } else {
    order.value = data
  }
  loading.value = false
}

onMounted(async () => {
  await loadBrand()
  const ok = await requireSession()
  if (!ok) {
    needLogin.value = true
    loading.value = false
    return
  }
  await load()
})

/* ---------------- 动作 ---------------- */

function goBack() {
  Taro.navigateBack().catch(() => {
    Taro.reLaunch({ url: '/pages/orders/index' })
  })
}

function goMine() {
  Taro.navigateTo({ url: '/pages/mine/index' })
}

function callPhone(phone: string) {
  Taro.makePhoneCall({ phoneNumber: phone }).catch(() => {})
}

function callCourier() {
  const phone = order.value?.deliverymanPhone
  if (phone) callPhone(phone)
}

function callService() {
  callPhone(brandHotline.value || FALLBACK_HOTLINE)
}

interface BarButton {
  key: string
  label: string
  primary?: boolean
}

/**
 * 底部按钮按后端 state 给。
 * 后端没有催单、售后申请接口，原「申请售后」去掉；
 * 取消订单只允许 state=0，所以只有待支付才给取消。
 */
const buttons = computed<BarButton[]>(() => {
  const o = order.value
  if (!o) return []
  if (o.state === '0') {
    return [
      { key: 'cancel', label: '取消订单' },
      { key: 'pay', label: '去支付', primary: true },
    ]
  }
  if (o.state === '3' && o.deliverymanPhone) {
    return [{ key: 'courier', label: '联系配送员', primary: true }]
  }
  if (o.state === '4' && o.evaluated !== true) {
    return [{ key: 'review', label: '评价', primary: true }]
  }
  return [{ key: 'service', label: '联系客服', primary: true }]
})

function onAction(key: string) {
  if (key === 'pay') {
    showPay.value = true
    return
  }
  if (key === 'cancel') {
    confirmCancel()
    return
  }
  if (key === 'courier') {
    callCourier()
    return
  }
  if (key === 'review') {
    openEval()
    return
  }
  callService()
}

async function confirmCancel() {
  const o = order.value
  if (!o) return
  const res = await Taro.showModal({
    title: '取消订单',
    content: '确定取消该订单？取消后不可恢复。',
    confirmText: '确认取消',
    confirmColor: '#D92D20',
    cancelText: '再想想',
  }).catch(() => null)
  if (!res || !res.confirm) return

  try {
    await cancelOrder(o.id)
    Taro.showToast({ title: '订单已取消', icon: 'none' })
    await load()
  } catch (e) {
    // request 层已 toast 服务端 message（如已支付订单只能联系商家退款）
  }
}

/* ---------------- 支付 ---------------- */

const showPay = ref(false)
const paying = ref(false)

const payAmount = computed(() => money(order.value?.actualAmount))

function closePay() {
  if (paying.value) return
  showPay.value = false
}

async function payByWechat() {
  const o = order.value
  if (!o || paying.value) return
  paying.value = true
  let stage: 'create' | 'pay' = 'create'
  try {
    const params = await createOrderWxPay(o.id)
    showPay.value = false
    stage = 'pay'
    // 后端返回的是微信 SDK 原始参数，只取 requestPayment 认识的字段
    await Taro.requestPayment({
      timeStamp: String(params.timeStamp ?? ''),
      nonceStr: String(params.nonceStr ?? ''),
      package: String(params.package ?? ''),
      signType: params.signType,
      paySign: String(params.paySign ?? ''),
    })
    // 微信回调可能丢失，支付成功后主动查一次单兜底同步状态
    try {
      await queryOrderPayStatus(o.id)
    } catch (e) {
      // 查单失败不影响已支付结果，微信回调会兜底
    }
    Taro.showToast({ title: '支付成功', icon: 'success' })
    await load()
  } catch (e: any) {
    if (stage === 'pay') {
      const msg = String(e?.errMsg || '')
      // 用户主动取消不是错误
      if (msg.indexOf('cancel') >= 0) Taro.showToast({ title: '已取消支付', icon: 'none' })
      else Taro.showToast({ title: '支付失败，请重试', icon: 'none' })
    }
    // create 阶段的失败由 request 层 toast 服务端 message
  } finally {
    paying.value = false
  }
}

async function payByBalance() {
  const o = order.value
  if (!o || paying.value) return
  paying.value = true
  try {
    await payOrderByBalance(o.id)
    showPay.value = false
    Taro.showToast({ title: '支付成功', icon: 'success' })
    await load()
  } catch (e) {
    // request 层已 toast 服务端 message（如余额不足）
  } finally {
    paying.value = false
  }
}

/* ---------------- 评价 ---------------- */

const showEval = ref(false)
const evalScore = ref(5)
const evalContent = ref('')
const evalSubmitting = ref(false)

function openEval() {
  evalScore.value = 5
  evalContent.value = ''
  showEval.value = true
}

function closeEval() {
  if (evalSubmitting.value) return
  showEval.value = false
}

async function submitEval() {
  const o = order.value
  if (!o || evalSubmitting.value) return
  if (evalScore.value < 1 || evalScore.value > 5) {
    Taro.showToast({ title: '请先选择评分', icon: 'none' })
    return
  }
  evalSubmitting.value = true
  try {
    await evaluateOrder({
      orderId: o.id,
      score: evalScore.value,
      content: evalContent.value.trim() || undefined,
    })
    Taro.showToast({ title: '评价成功', icon: 'success' })
    showEval.value = false
    await load()
  } catch (e) {
    // request 层已 toast 服务端 message（如订单未完成 / 已评价）
  } finally {
    evalSubmitting.value = false
  }
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.detail {
  min-height: 100vh;
  background: var(--bg);
}

/* ---------- 导航 ---------- */
.nav {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--p-soft);
}

.nav__bar {
  display: flex;
  align-items: center;
  gap: r(4);
  padding: 0 r(8) 0 r(8);
}

.nav__back {
  width: r(32);
  height: r(32);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav__title {
  font-size: r(17);
  font-weight: 600;
  color: var(--n900);
}

/* ---------- 状态区 ---------- */
.status {
  background: var(--p-soft);
  padding: r(4) r(16) r(16);
}

.status__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: r(8);
}

.status__t {
  font-size: r(22);
  line-height: r(30);
  font-weight: 600;
  color: var(--n900);
}

.status__eta {
  flex-shrink: 0;
  height: r(22);
  padding: 0 r(8);
  border-radius: r(6);
  background: #ffffff;
  color: var(--p);
  font-size: r(11);
  font-weight: 500;
  display: flex;
  align-items: center;
}

.status__d {
  display: block;
  margin-top: r(6);
  font-size: r(13);
  color: var(--n700);
}

.steps {
  display: flex;
  gap: r(4);
  margin-top: r(14);
}

.steps__s {
  flex: 1;
  height: r(4);
  border-radius: r(2);
  background: #d8e4f2;

  &--on {
    background: var(--p);
  }
}

.steps__labels {
  display: flex;
  margin-top: r(6);

  text {
    flex: 1;
    font-size: r(11);
    color: var(--n400);

    &:nth-child(4) {
      text-align: right;
    }
  }

  .steps__lb--on {
    color: var(--n700);
  }
}

/* ---------- 加载中 / 失败 / 未登录 ---------- */
.state {
  margin: r(40) r(16) 0;
  padding: r(32) r(16);
  background: #ffffff;
  border-radius: r(16);
  text-align: center;
}

.state__ic {
  width: r(64);
  height: r(64);
  margin: 0 auto;
  border-radius: r(32);
  background: var(--p-soft);
  display: flex;
  align-items: center;
  justify-content: center;
}

.state__t {
  display: block;
  margin-top: r(12);
  font-size: r(14);
  font-weight: 600;
  color: var(--n700);
}

.state__d {
  display: block;
  margin-top: r(4);
  font-size: r(11);
  color: var(--n400);
}

.state__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: r(36);
  margin-top: r(16);
  padding: 0 r(20);
  border-radius: r(18);
  background: var(--p);
  color: #ffffff;
  font-size: r(13);
  font-weight: 500;

  &--tap {
    opacity: 0.85;
  }
}

/* ---------- 卡片 ---------- */
.body {
  padding: r(12) r(16) 0;
}

.card {
  padding: r(16);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }
}

.card__hd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: r(8);
}

.card__t {
  font-size: r(15);
  font-weight: 600;
  color: var(--n900);
}

.card__sub {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n400);
}

/* ---------- 配送员 ---------- */
.courier {
  display: flex;
  align-items: center;
  gap: r(12);
}

.courier__av {
  width: r(40);
  height: r(40);
  border-radius: r(20);
  background: #fef3c7;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.courier__main {
  flex: 1;
  min-width: 0;
}

.courier__name {
  display: block;
  font-size: r(14);
  font-weight: 600;
  color: var(--n900);
}

.courier__info {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: var(--n500);
}

.courier__call {
  width: r(36);
  height: r(36);
  border-radius: r(18);
  background: var(--p-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &--tap {
    opacity: 0.7;
  }
}

/* ---------- 时间轴 ---------- */
.tl {
  position: relative;
  margin-top: r(14);
  padding-left: r(20);

  &::before {
    content: '';
    position: absolute;
    left: r(3);
    top: r(6);
    bottom: r(8);
    width: 2rpx;
    background: #e6ebf2;
  }
}

.tl__i {
  position: relative;
  padding-bottom: r(16);

  &:last-child {
    padding-bottom: 0;
  }
}

.tl__dot {
  position: absolute;
  left: r(-20);
  top: r(4);
  width: r(8);
  height: r(8);
  border-radius: r(4);
  background: #d8dfe9;
}

.tl__i--done .tl__dot {
  background: var(--p);
}

.tl__t {
  display: block;
  font-size: r(13);
  line-height: r(18);
  color: var(--n500);
}

.tl__i--done .tl__t {
  font-weight: 500;
  color: var(--n900);
}

.tl__d {
  display: block;
  margin-top: r(3);
  font-size: r(11);
  line-height: r(16);
  color: var(--n400);
}

.tl__empty {
  margin-top: r(12);
  padding: r(14) 0;
  text-align: center;
  font-size: r(12);
  color: var(--n400);
}

/* ---------- 商品 ---------- */
.goods {
  display: flex;
  align-items: center;
  gap: r(10);
  margin-top: r(10);
}

.goods__ic,
.goods__img {
  width: r(44);
  height: r(44);
  border-radius: r(12);
  flex-shrink: 0;
}

.goods__ic {
  background: #dde8ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.goods__img {
  display: block;
}

.goods__main {
  flex: 1;
  min-width: 0;
}

.goods__n {
  display: block;
  font-size: r(13);
  color: var(--n900);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.goods__p {
  display: block;
  margin-top: r(2);
  font-size: r(11);
  color: var(--n400);
}

.goods__sum {
  flex-shrink: 0;
  font-size: r(13);
  font-weight: 600;
  color: var(--n900);
  font-variant-numeric: tabular-nums;
}

.sums {
  margin-top: r(12);
  padding-top: r(12);
  border-top: 1rpx dashed #e2e8f0;
}

.sums__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(2) 0;
}

.sums__k {
  font-size: r(12);
  color: var(--n500);
}

.sums__v {
  font-size: r(12);
  color: var(--n700);

  &--cut {
    color: #d92d20;
  }
}

.total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: r(8);
}

.total__k {
  font-size: r(12);
  color: var(--n500);
}

.total__v {
  font-size: r(17);
  font-weight: 600;
  color: var(--p);
}

.meta {
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1rpx solid var(--line);
}

.meta__row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: r(12);
  padding: r(4) 0;
}

.meta__k {
  flex-shrink: 0;
  font-size: r(12);
  color: var(--n500);
}

.meta__v {
  flex: 1;
  min-width: 0;
  text-align: right;
  font-size: r(12);
  color: var(--n700);
}

.safe-pad {
  height: r(120);
  margin-bottom: constant(safe-area-inset-bottom);
  margin-bottom: env(safe-area-inset-bottom);
}

/* ---------- 底部操作 ---------- */
.bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  background: #ffffff;
  border-top: 1rpx solid var(--line);
  /* 安全区由外层承担，内层只管按钮，避免 calc 里混 rpx */
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);
}

.bar__inner {
  display: flex;
  gap: r(10);
  padding: r(10) r(16);
}

.bar__btn {
  flex: 1;
  height: r(46);
  border-radius: r(23);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(15);
  font-weight: 500;

  &--ghost {
    background: #ffffff;
    border: 1rpx solid #d9dfe8;
    color: var(--n700);
  }

  &--primary {
    background: var(--p);
    color: #ffffff;
  }

  &--tap {
    opacity: 0.85;
  }
}

/* ---------- 弹层 ---------- */
.mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  z-index: 50;
  background: rgba(15, 23, 42, 0.45);
}

.sheet {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-8) r(32) rgba(15, 23, 42, 0.18);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__hd {
    position: relative;
    height: r(44);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__handle {
    position: absolute;
    left: 50%;
    top: r(6);
    width: r(36);
    height: r(4);
    margin-left: r(-18);
    border-radius: r(2);
    background: #e2e8f0;
  }

  &__t {
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__close {
    position: absolute;
    right: r(14);
    top: r(9);
    width: r(26);
    height: r(26);
    border-radius: r(13);
    background: #eef2f7;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #e2e8f0;
    }
  }

  &__body {
    padding: r(4) r(16) r(16);
  }

  &__amt {
    display: block;
    margin-bottom: r(10);
    font-size: r(13);
    color: var(--n500);
  }

  &__btn {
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

    &--off {
      opacity: 0.6;
    }
  }
}

.payopt {
  display: flex;
  align-items: center;
  gap: r(10);
  padding: r(12);
  margin-bottom: r(8);
  border-radius: r(12);
  border: 1rpx solid var(--line);
  background: #ffffff;

  &--tap {
    background: var(--p-soft);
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

    &--wx {
      background: #e8f8ee;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__t {
    display: block;
    font-size: r(14);
    font-weight: 500;
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }
}

.stars {
  display: flex;
  align-items: center;
  gap: r(6);
}

.star {
  font-size: r(26);
  line-height: r(34);
  color: #d8dfe9;

  &--on {
    color: #f59e0b;
  }
}

.stars__v {
  margin-left: r(6);
  font-size: r(12);
  color: var(--n500);
}

.eval__ta {
  width: 100%;
  height: r(96);
  margin-top: r(12);
  padding: r(10) r(12);
  box-sizing: border-box;
  border-radius: r(12);
  border: 1rpx solid var(--line);
  background: #f8fafc;
  font-size: r(13);
  line-height: 1.6;
  color: var(--n900);
}

.eval__ph {
  color: var(--n400);
}

.eval__cnt {
  display: block;
  margin-top: r(4);
  text-align: right;
  font-size: r(10);
  color: var(--n400);
}
</style>
