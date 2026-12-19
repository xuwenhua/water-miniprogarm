<template>
  <view class="page">
    <view class="nav" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="nav__bar" :style="'height:' + navBarHeight + 'px'">
        <view class="nav__back" hover-class="nav__back--tap" @tap="goBack">
          <AppIcon name="back" :size="22" color="#334155" :stroke="1.9" />
        </view>
        <text class="nav__t">确认订单</text>
      </view>
    </view>

    <!-- 没有下单草稿：回选品页 -->
    <view v-if="!draft" class="state">
      <view class="state__ic">
        <AppIcon name="box" :size="28" color="#94A3B8" :stroke="1.7" />
      </view>
      <text class="state__t">购物车是空的</text>
      <text class="state__d">先去选点水，再回来确认订单</text>
      <view class="state__btn" hover-class="state__btn--tap" @tap="goGoods">
        <text>去选品</text>
      </view>
    </view>

    <view v-else class="body">
      <!-- 配送方式 -->
      <view class="seg2">
        <view
          class="seg2__i"
          :class="{ 'seg2__i--on': mode === 'delivery' }"
          @tap="setMode('delivery')"
        >
          <text>送水上门</text>
        </view>
        <view
          class="seg2__i"
          :class="{ 'seg2__i--on': mode === 'pickup' }"
          @tap="setMode('pickup')"
        >
          <text>网点自取</text>
        </view>
      </view>

      <!-- 收货地址：到店自取后端也要求 addressId，所以两种模式都显示 -->
      <view class="card">
        <view class="addr" hover-class="addr--tap" @tap="onChangeAddr">
          <view class="addr__ic">
            <AppIcon name="pin" :size="18" color="#0F62D6" :stroke="1.7" />
          </view>
          <view v-if="addr" class="addr__main">
            <text class="addr__t">{{ addrText }}</text>
            <text class="addr__s">{{ addr.contactName }} {{ addr.contactPhone }} · {{ draft.pointName }}</text>
          </view>
          <view v-else class="addr__main">
            <text class="addr__t">请先添加收货地址</text>
            <text class="addr__s">下单必须填写收货地址</text>
          </view>
          <text class="link">{{ addr ? '更换' : '去添加' }}</text>
        </view>

        <view v-if="mode === 'delivery'" class="grid2">
          <view class="fld">
            <text class="fld__k">所在楼层</text>
            <picker mode="selector" :range="FLOORS" :value="floorIdx" @change="onFloorChange">
              <view class="fld__v">
                <text>{{ FLOORS[floorIdx] }}</text>
                <AppIcon name="chevd" :size="13" color="#94A3B8" :stroke="1.9" />
              </view>
            </picker>
          </view>
          <view class="fld">
            <text class="fld__k">是否有电梯</text>
            <view class="mini">
              <view class="mini__i" :class="{ 'mini__i--on': hasLift }" @tap="setLift(true)">
                <text>有</text>
              </view>
              <view class="mini__i" :class="{ 'mini__i--on': !hasLift }" @tap="setLift(false)">
                <text>无</text>
              </view>
            </view>
          </view>
        </view>

        <view class="tip" :class="feeTipWarn ? 'tip--warn' : 'tip--ok'">
          <text>{{ modeTip }}</text>
        </view>
      </view>

      <!-- 商品 -->
      <view class="card">
        <view v-for="it in items" :key="it.specId" class="goods">
          <view class="goods__ic" :style="'background:' + toneOf(it).bg">
            <AppIcon :name="iconOf(it)" :size="22" :color="toneOf(it).color" :stroke="1.7" />
          </view>
          <view class="goods__main">
            <text class="goods__n">{{ it.name }}</text>
            <text class="goods__p num">¥{{ it.price }} / {{ it.unit || '件' }}</text>
          </view>
          <view class="step">
            <view class="step__b" hover-class="step__b--tap" @tap="changeQty(it, -1)">
              <AppIcon name="minus" :size="13" color="#0F62D6" :stroke="2.4" />
            </view>
            <text class="step__n num">{{ it.qty }}</text>
            <view class="step__b step__b--plus" hover-class="step__b--tap" @tap="changeQty(it, 1)">
              <AppIcon name="plus" :size="13" color="#FFFFFF" :stroke="2.4" />
            </view>
          </view>
        </view>
      </view>

      <!-- 空桶与押桶：全部以试算接口返回为准 -->
      <view class="card">
        <view class="card__h">
          <AppIcon name="barrel" :size="16" color="#0E9384" :stroke="1.6" />
          <text class="card__t">空桶与押桶</text>
        </view>

        <view class="row">
          <view class="row__main">
            <text class="row__t">需要回收空桶</text>
            <text class="row__s">配送员上门带走，可抵扣押金</text>
          </view>
          <view class="step step--acc">
            <view class="step__b step__b--acc" hover-class="step__b--tap" @tap="changeEmpty(-1)">
              <AppIcon name="minus" :size="13" color="#0E9384" :stroke="2.4" />
            </view>
            <text class="step__n num">{{ empty }}</text>
            <view class="step__b step__b--accfill" hover-class="step__b--tap" @tap="changeEmpty(1)">
              <AppIcon name="plus" :size="13" color="#FFFFFF" :stroke="2.4" />
            </view>
          </view>
        </view>

        <view class="dep">
          <view class="dep__i">
            <text class="dep__v num">{{ calc ? calc.depositBucketBalance : '—' }}</text>
            <text class="dep__k">已押桶</text>
          </view>
          <view class="dep__i">
            <text class="dep__v num">{{ calc ? calc.depositBucketNum : '—' }}</text>
            <text class="dep__k">本单新增押桶</text>
          </view>
          <view class="dep__i">
            <text class="dep__v num">{{ calc ? '¥' + calc.depositPrice : '—' }}</text>
            <text class="dep__k">押金/桶</text>
          </view>
        </view>

        <text v-if="calc" class="dep__note">
          本单回收 {{ calc.returnBucketNum }} 个空桶，新增押桶 {{ calc.depositBucketNum }} 个 · 押金 ¥{{ calc.depositAmount.toFixed(2) }}
        </text>
        <text v-else class="dep__note">正在按网点规则计算…</text>
      </view>

      <!-- 配送时间与备注 -->
      <view class="card">
        <text class="card__t">{{ mode === 'delivery' ? '送达时间' : '到店时间' }}</text>
        <view class="slots">
          <view
            class="slot"
            :class="{ 'slot--on': deliveryType === '1' }"
            @tap="pickType('1')"
          >
            <text class="slot__t">尽快安排</text>
            <text class="slot__s">下单后立即处理</text>
          </view>
          <view
            class="slot"
            :class="{ 'slot--on': deliveryType === '2' }"
            @tap="pickType('2')"
          >
            <text class="slot__t">预约时间</text>
            <text class="slot__s">指定日期与时段</text>
          </view>
        </view>

        <!-- 后端没有时段列表接口，预约时间只能让用户自己选 -->
        <view v-if="deliveryType === '2'" class="grid2">
          <view class="fld">
            <text class="fld__k">日期</text>
            <picker mode="date" :value="apptDate" :start="today" :end="maxDate" @change="onDateChange">
              <view class="fld__v">
                <text>{{ apptDate }}</text>
                <AppIcon name="chevd" :size="13" color="#94A3B8" :stroke="1.9" />
              </view>
            </picker>
          </view>
          <view class="fld">
            <text class="fld__k">时间</text>
            <picker mode="selector" :range="TIMES" :value="timeIdx" @change="onTimeChange">
              <view class="fld__v">
                <text>{{ TIMES[timeIdx] }}</text>
                <AppIcon name="chevd" :size="13" color="#94A3B8" :stroke="1.9" />
              </view>
            </picker>
          </view>
        </view>

        <textarea
          v-model="note"
          class="note"
          maxlength="60"
          placeholder="备注：如放门口、敲门轻一点、家里有老人"
          placeholder-class="note__ph"
        />
      </view>

      <!-- 支付 -->
      <view class="card">
        <text class="card__t">支付方式</text>
        <view class="pays">
          <view
            class="pay"
            :class="{ 'pay--off': !ticketTimes }"
            @tap="pickPay('ticket')"
          >
            <view class="pay__ic pay__ic--amber">
              <AppIcon name="ticket" :size="17" color="#B45309" :stroke="1.7" />
            </view>
            <view class="pay__main">
              <text class="pay__t">水票抵扣</text>
              <text class="pay__s">{{ ticketHint }}</text>
            </view>
            <view class="radio" :class="{ 'radio--on': pay === 'ticket' }" />
          </view>

          <!-- 水票抵完还有余额要付时，再选剩下的怎么付 -->
          <view v-if="pay === 'ticket' && calc && calc.actualAmount > 0" class="rest">
            <text class="rest__h">水票抵扣后还差 ¥{{ calc.actualAmount.toFixed(2) }}，剩余部分用</text>
            <view class="rest__opts">
              <view
                class="rest__o"
                :class="{ 'rest__o--on': restPay === 'wechat' }"
                @tap="pickRest('wechat')"
              >
                <text>微信支付</text>
              </view>
              <view
                class="rest__o"
                :class="{ 'rest__o--on': restPay === 'balance' }"
                @tap="pickRest('balance')"
              >
                <text>储值余额</text>
              </view>
            </view>
          </view>

          <view class="pay" @tap="pickPay('balance')">
            <view class="pay__ic pay__ic--blue">
              <AppIcon name="wallet" :size="17" color="#0F62D6" :stroke="1.7" />
            </view>
            <view class="pay__main">
              <text class="pay__t">储值余额</text>
              <text class="pay__s" :class="{ 'pay__s--warn': balanceShort > 0 }">
                {{ balanceText }}
              </text>
            </view>
            <view class="radio" :class="{ 'radio--on': pay === 'balance' }" />
          </view>

          <view class="pay" @tap="pickPay('wechat')">
            <view class="pay__ic pay__ic--green">
              <AppIcon name="wechat" :size="18" color="#07C160" :stroke="1.6" />
            </view>
            <view class="pay__main">
              <text class="pay__t">微信支付</text>
              <text class="pay__s">推荐</text>
            </view>
            <view class="radio" :class="{ 'radio--on': pay === 'wechat' }" />
          </view>
        </view>

        <view class="cp" hover-class="cp--tap" @tap="showCoupons = true">
          <view class="cp__l">
            <AppIcon name="coupon" :size="15" color="#D92D20" :stroke="1.7" />
            <text class="cp__t">优惠券</text>
          </view>
          <text class="cp__v" :class="{ 'cp__v--off': !couponId }">{{ couponText }}</text>
        </view>
      </view>

      <!-- 费用明细 -->
      <view class="card">
        <view class="fee">
          <text class="fee__k">商品金额</text>
          <text class="fee__v num">{{ calc ? '¥' + calc.goodsAmount.toFixed(2) : '—' }}</text>
        </view>
        <view class="fee">
          <text class="fee__k">配送费</text>
          <text class="fee__v num">{{ calc ? '¥' + calc.deliveryFee.toFixed(2) : '—' }}</text>
        </view>
        <view class="fee">
          <text class="fee__k">上楼费</text>
          <text class="fee__v num">{{ calc ? '¥' + calc.upstairsFee.toFixed(2) : '—' }}</text>
        </view>
        <view v-if="calc && calc.depositAmount > 0" class="fee">
          <text class="fee__k">新增押桶押金</text>
          <text class="fee__v num">¥{{ calc.depositAmount.toFixed(2) }}</text>
        </view>
        <view v-if="calc && calc.ticketDeductAmount > 0" class="fee">
          <text class="fee__k">水票抵扣</text>
          <text class="fee__v fee__v--green num">-¥{{ calc.ticketDeductAmount.toFixed(2) }}（{{ calc.ticketTimes }} 次）</text>
        </view>
        <view v-if="calc && calc.couponAmount > 0" class="fee">
          <text class="fee__k">优惠券</text>
          <text class="fee__v fee__v--red num">-¥{{ calc.couponAmount.toFixed(2) }}</text>
        </view>
      </view>

      <view v-if="calcError" class="tip tip--warn">
        <text>{{ calcError }}</text>
        <text class="tip__retry" @tap="runCalc">重试</text>
      </view>

      <view class="safe-pad" />
    </view>

    <view v-if="draft" class="bar">
      <view class="bar__inner">
        <view class="bar__l">
          <view class="bar__row">
            <text class="bar__k">合计</text>
            <text class="bar__v num">{{ calc ? '¥' + calc.actualAmount.toFixed(2) : '计算中…' }}</text>
          </view>
          <text class="bar__h">{{ payHint }}</text>
        </view>
        <view
          class="bar__btn"
          :class="{ 'bar__btn--off': !canSubmit }"
          hover-class="bar__btn--tap"
          @tap="submit"
        >
          <text>{{ submitting ? '提交中…' : '提交订单' }}</text>
        </view>
      </view>
    </view>

    <!-- 优惠券选择 -->
    <view v-if="showCoupons" class="sheet">
      <view class="sheet__mask" @tap="showCoupons = false" />
      <view class="sheet__body">
        <view class="sheet__hd">
          <text class="sheet__t">选择优惠券</text>
          <view class="sheet__close" hover-class="sheet__close--tap" @tap="showCoupons = false">
            <AppIcon name="close" :size="16" color="#475569" :stroke="2.1" />
          </view>
        </view>
        <scroll-view scroll-y class="sheet__list">
          <view class="cpn" :class="{ 'cpn--on': !couponId }" @tap="pickCoupon('')">
            <view class="radio radio--sm" :class="{ 'radio--on': !couponId }" />
            <view class="cpn__main">
              <text class="cpn__n">不使用优惠券</text>
            </view>
          </view>
          <view
            v-for="c in coupons"
            :key="c.id"
            class="cpn"
            :class="{ 'cpn--on': couponId === c.id }"
            @tap="pickCoupon(c.id)"
          >
            <view class="radio radio--sm" :class="{ 'radio--on': couponId === c.id }" />
            <view class="cpn__main">
              <text class="cpn__n">{{ c.couponName }}</text>
              <text class="cpn__s">
                {{ c.minAmount ? '满 ¥' + c.minAmount + ' 可用 · ' : '' }}有效期至 {{ c.expireTime }}
              </text>
            </view>
          </view>
          <text v-if="!coupons.length" class="cpn__empty">本单暂无可用优惠券</text>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { tone, type ItemIcon, type Tone } from '../../mock/orders'
import {
  confirmOrder,
  createOrder,
  createOrderWxPay,
  getAddressList,
  getAvailableCoupons,
  getMyTickets,
  getRechargeAccount,
  payOrderByBalance,
  queryOrderPayStatus,
  type ConfirmOrder,
  type CreateOrderPayload,
  type UserAddress,
  type UserCoupon,
} from '../../services/api'
import { requireSession } from '../../services/auth'

const { statusBarHeight, navBarHeight } = getNavLayout()

type IconName = ItemIcon | 'ticket' | 'barrel' | 'box' | 'store'

/** 选品页写入的草稿：下单只需要 specId + quantity，其余字段用于展示 */
interface DraftItem {
  specId: string
  goodsId?: string
  name: string
  price: number
  qty: number
  unit?: string
  cat?: string
  icon?: string
  tone?: string
}

interface Draft {
  pointId: string
  pointName: string
  merchantNo?: string
  mode: 'delivery' | 'pickup'
  items: DraftItem[]
}

function readDraft(): Draft | null {
  const d = Taro.getStorageSync('qq_order_draft') as Draft | ''
  if (!d || !d.pointId || !Array.isArray(d.items) || !d.items.length) return null
  return d
}

const draft = readDraft()

const items = ref<DraftItem[]>(draft ? draft.items.map((it) => ({ ...it })) : [])
const mode = ref<'delivery' | 'pickup'>(draft?.mode === 'pickup' ? 'pickup' : 'delivery')

const toneOf = (it: DraftItem) => tone((it.tone || 'blue') as Tone)
const iconOf = (it: DraftItem): IconName => (it.icon || 'box') as IconName

/* ---------------- 地址、楼层、电梯 ---------------- */

const addr = ref<UserAddress | null>(null)

const addrText = computed(() => {
  const a = addr.value
  if (!a) return ''
  return [
    [a.province, a.city, a.district].filter(Boolean).join(' '),
    a.communityName,
    a.building,
    a.roomNo,
  ]
    .filter(Boolean)
    .join(' ')
})

// 地址模型里没有楼层和电梯，它们只影响本单上楼费，所以留在确认页选
const FLOORS = ['1 楼', '2 楼', '3 楼', '4 楼', '5 楼', '6 楼', '7 楼及以上']
const floorIdx = ref(0)
const hasLift = ref(true)

/* ---------------- 空桶 ---------------- */

const empty = ref(0)
/** 最多能交回手里已押的空桶数，由试算接口给出 */
const maxEmpty = computed(() => calc.value?.depositBucketBalance ?? 0)

/* ---------------- 配送时间 ---------------- */

const pad = (n: number) => String(n).padStart(2, '0')
function dateStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const deliveryType = ref<'1' | '2'>('1')
const today = dateStr(new Date())
const maxDate = dateStr(new Date(Date.now() + 7 * 24 * 3600 * 1000))
const apptDate = ref(today)
const TIMES: string[] = []
for (let h = 7; h <= 21; h++) {
  TIMES.push(`${pad(h)}:00`)
  TIMES.push(`${pad(h)}:30`)
}
const timeIdx = ref(TIMES.indexOf('10:00'))
const note = ref('')

/* ---------------- 支付 ---------------- */

const pay = ref<'wechat' | 'balance' | 'ticket'>('wechat')
/** 选水票抵扣时，抵完还差的钱怎么付 */
const restPay = ref<'wechat' | 'balance'>('wechat')
const ticketTimes = ref(0)
const balance = ref<number | null>(null)
const couponId = ref('')
const coupons = ref<UserCoupon[]>([])
const showCoupons = ref(false)

/* ---------------- 试算 ---------------- */

const calc = ref<ConfirmOrder | null>(null)
const calcError = ref('')
const calcSeq = ref(0)
const ready = ref(false)
const submitting = ref(false)

function buildPayload(): CreateOrderPayload | null {
  if (!draft || !addr.value) return null
  const p: CreateOrderPayload = {
    pointId: draft.pointId,
    addressId: addr.value.id,
    deliveryMode: mode.value === 'pickup' ? '2' : '1',
    payMethod: pay.value === 'balance' ? '0' : pay.value === 'wechat' ? '1' : '2',
    items: items.value.map((it) => ({ specId: it.specId, quantity: it.qty })),
  }
  if (mode.value === 'delivery') {
    p.floorNo = floorIdx.value + 1
    p.hasElevator = hasLift.value ? '1' : '0'
  }
  if (empty.value > 0) p.returnBucketNum = empty.value
  if (couponId.value) p.userCouponId = couponId.value
  if (note.value.trim()) p.userRemark = note.value.trim()
  if (deliveryType.value === '2') {
    p.deliveryType = '2'
    p.appointmentTime = `${apptDate.value} ${TIMES[timeIdx.value]}:00`
  }
  return p
}

let calcTimer: any = null
/** 输入变化后合并成一次试算，连续点加减号不会打出一串请求 */
function scheduleCalc(delay = 220) {
  if (calcTimer) clearTimeout(calcTimer)
  calcTimer = setTimeout(() => {
    calcTimer = null
    runCalc()
  }, delay)
}

async function runCalc() {
  const payload = buildPayload()
  if (!payload) {
    calc.value = null
    calcError.value = ready.value ? '请先添加收货地址' : ''
    return
  }
  const seq = ++calcSeq.value
  calcError.value = ''
  try {
    const res = await confirmOrder(payload, true)
    if (seq !== calcSeq.value) return
    calc.value = res
    // 手里没那么多空桶可交时，收紧步进器
    if (empty.value > res.depositBucketBalance) {
      empty.value = res.depositBucketBalance
      scheduleCalc(0)
      return
    }
    loadCoupons(res.goodsAmount)
  } catch (e: any) {
    if (seq !== calcSeq.value) return
    const msg = String(e?.message || '')
    // 选了券但金额变化后不再满足门槛：后端直接报错，去掉券再算一次
    if (payload.userCouponId && msg.includes('优惠券')) {
      couponId.value = ''
      Taro.showToast({ title: '优惠券不满足使用条件，已取消', icon: 'none' })
      runCalc()
      return
    }
    calc.value = null
    calcError.value = msg || '金额计算失败'
  }
}

let lastCouponAmount = -1
/** 可用券跟商品金额挂钩（门槛），金额变了才重拉 */
async function loadCoupons(amount: number) {
  if (!draft || amount === lastCouponAmount) return
  lastCouponAmount = amount
  const list = await getAvailableCoupons({
    amount,
    pointId: draft.pointId,
    merchantNo: draft.merchantNo,
  })
  coupons.value = list || []
  if (couponId.value && !coupons.value.some((c) => c.id === couponId.value)) {
    couponId.value = ''
    scheduleCalc(0)
  }
}

/* ---------------- 初始化 ---------------- */

async function init() {
  ready.value = true
  const ok = await requireSession()
  if (!ok) {
    calcError.value = '请先登录'
    return
  }
  try {
    const list = await getAddressList()
    // 地址页可能已经选过一条，优先用它
    if (!addr.value) addr.value = list.find((a) => a.isDefault === '1') || list[0] || null
  } catch (e) {
    // 失败信息由 request 层统一 toast
  }
  // 水票次数和余额只是提示，失败不阻塞试算
  getMyTickets().then((t) => {
    ticketTimes.value = Number(t?.availableTimes) || 0
  })
  getRechargeAccount().then((a) => {
    if (a) balance.value = Number(a.pointAccountAmountBalance) || 0
  })
  await runCalc()
}

useDidShow(() => {
  if (!draft) return
  const picked = Taro.getStorageSync('qq_addr_pick') as UserAddress | ''
  if (picked && picked.id) {
    Taro.removeStorageSync('qq_addr_pick')
    addr.value = picked
    if (ready.value) {
      scheduleCalc(0)
      return
    }
  }
  if (!ready.value) init()
})

/* ---------------- 交互 ---------------- */

function goBack() {
  Taro.navigateBack().catch(() => Taro.reLaunch({ url: '/pages/goods/index' }))
}

function goGoods() {
  Taro.reLaunch({ url: '/pages/goods/index' })
}

function goOrders() {
  Taro.redirectTo({ url: '/pages/orders/index' })
}

function onChangeAddr() {
  Taro.navigateTo({ url: '/pages/address/index?select=1' })
}

function setMode(m: 'delivery' | 'pickup') {
  if (mode.value === m) return
  mode.value = m
  scheduleCalc()
}

function onFloorChange(e: any) {
  floorIdx.value = Number(e.detail.value)
  scheduleCalc()
}

function setLift(v: boolean) {
  if (hasLift.value === v) return
  hasLift.value = v
  scheduleCalc()
}

function changeQty(it: DraftItem, d: number) {
  const next = it.qty + d
  if (next < 1) {
    Taro.showToast({ title: '至少保留 1 件，不需要可返回删掉', icon: 'none' })
    return
  }
  it.qty = next
  scheduleCalc()
}

function changeEmpty(d: number) {
  const next = empty.value + d
  if (next < 0) return
  if (next > maxEmpty.value) {
    Taro.showToast({ title: `最多交回 ${maxEmpty.value} 个空桶`, icon: 'none' })
    return
  }
  empty.value = next
  scheduleCalc()
}

function pickType(t: '1' | '2') {
  if (deliveryType.value === t) return
  deliveryType.value = t
  scheduleCalc()
}

function onDateChange(e: any) {
  apptDate.value = String(e.detail.value)
  scheduleCalc()
}

function onTimeChange(e: any) {
  timeIdx.value = Number(e.detail.value)
  scheduleCalc()
}

function pickPay(k: 'wechat' | 'balance' | 'ticket') {
  if (k === 'ticket' && !ticketTimes.value) {
    Taro.showToast({ title: '暂无可用水票', icon: 'none' })
    return
  }
  if (pay.value === k) return
  pay.value = k
  scheduleCalc(0)
}

function pickRest(k: 'wechat' | 'balance') {
  if (restPay.value === k) return
  restPay.value = k
}

function pickCoupon(id: string) {
  showCoupons.value = false
  if (couponId.value === id) return
  couponId.value = id
  scheduleCalc(0)
}

/* ---------------- 展示文案 ---------------- */

const feeTipWarn = computed(
  () => !!calc.value && (calc.value.upstairsFee > 0 || calc.value.deliveryFee > 0),
)

const modeTip = computed(() => {
  if (!draft) return ''
  if (!calc.value) return '正在按网点规则计算费用…'
  if (mode.value === 'pickup') return `${draft.pointName} · 到店自取`
  if (calc.value.upstairsFee > 0) {
    return `${hasLift.value ? '' : '无电梯 '}${FLOORS[floorIdx.value]}，上楼费 ¥${calc.value.upstairsFee.toFixed(2)}`
  }
  if (calc.value.deliveryFee > 0) return `配送费 ¥${calc.value.deliveryFee.toFixed(2)}`
  return '本单免配送费和上楼费'
})

const ticketHint = computed(() => {
  if (!ticketTimes.value) return '暂无可用水票'
  if (pay.value !== 'ticket' || !calc.value) return `可用 ${ticketTimes.value} 次`
  if (!calc.value.ticketTimes) return '本单商品不支持水票抵扣'
  return `本单核销 ${calc.value.ticketTimes} 次，抵扣 ¥${calc.value.ticketDeductAmount.toFixed(2)}`
})

/** 本次实际要用余额付的钱 */
const balanceNeed = computed(() => {
  if (!calc.value) return 0
  if (pay.value === 'balance') return calc.value.actualAmount
  if (pay.value === 'ticket' && restPay.value === 'balance') return calc.value.actualAmount
  return 0
})

const balanceShort = computed(() =>
  balance.value === null ? 0 : Math.max(0, balanceNeed.value - balance.value),
)

const balanceText = computed(() => {
  if (balance.value === null) return '读取中…'
  if (balanceShort.value > 0) {
    return `余额 ¥${balance.value.toFixed(2)}，还差 ¥${balanceShort.value.toFixed(2)}`
  }
  return `可用 ¥${balance.value.toFixed(2)}`
})

const couponText = computed(() => {
  const c = coupons.value.find((x) => x.id === couponId.value)
  if (c) return c.couponName
  return coupons.value.length ? `${coupons.value.length} 张可用` : '暂无可用'
})

const payHint = computed(() => {
  if (calcError.value) return calcError.value
  if (!calc.value) return '正在计算金额…'
  const amount = calc.value.actualAmount
  if (pay.value === 'ticket') {
    if (!calc.value.ticketTimes) return '本单没有可核销的水票，请改用其他支付方式'
    if (amount <= 0) return '水票全额抵扣，无需另付'
    return `水票抵扣 ${calc.value.ticketTimes} 次，剩余 ¥${amount.toFixed(2)} 用${restPay.value === 'balance' ? '余额' : '微信'}支付`
  }
  if (pay.value === 'balance') {
    if (balanceShort.value > 0) return `余额不足，还差 ¥${balanceShort.value.toFixed(2)}`
    return `余额支付，支付后剩 ¥${((balance.value || 0) - amount).toFixed(2)}`
  }
  return amount > 0 ? '微信支付' : '无需支付'
})

const canSubmit = computed(
  () =>
    !!calc.value &&
    !calcError.value &&
    !submitting.value &&
    (pay.value !== 'ticket' || calc.value.ticketTimes > 0),
)

/* ---------------- 提交 ---------------- */

async function submit() {
  if (!canSubmit.value || !draft) return

  if (balanceNeed.value > 0 && balanceShort.value > 0) {
    Taro.showModal({
      title: '余额不足',
      content: `当前余额 ¥${(balance.value || 0).toFixed(2)}，还差 ¥${balanceShort.value.toFixed(2)}，可先充值或改用微信支付。`,
      confirmText: '去充值',
      confirmColor: '#0F62D6',
      cancelText: '改用微信',
    })
      .then((res) => {
        if (res.confirm) Taro.navigateTo({ url: '/pages/wallet/index' })
        else if (pay.value === 'ticket') restPay.value = 'wechat'
        else pay.value = 'wechat'
      })
      .catch(() => {})
    return
  }

  const payload = buildPayload()
  if (!payload) return

  submitting.value = true
  Taro.showLoading({ title: '提交中', mask: true })
  try {
    const created = await createOrder(payload)
    // 订单已落库，草稿立刻作废，避免取消支付后回到本页重复下单
    Taro.removeStorageSync('qq_order_draft')

    // 水票全额抵扣时后端直接置为已支付
    if (created.payState === '1' || created.actualAmount <= 0) {
      done('下单成功')
      return
    }

    const method = pay.value === 'balance' ? 'balance' : pay.value === 'wechat' ? 'wechat' : restPay.value
    if (method === 'balance') {
      await payOrderByBalance(created.orderId)
      done('支付成功')
      return
    }

    const params = await createOrderWxPay(created.orderId)
    try {
      await Taro.requestPayment(params as any)
    } catch (err) {
      // 用户取消或支付失败：订单已经生成，留在待支付里，去订单列表继续付
      Taro.hideLoading()
      Taro.showToast({ title: '未完成支付，可在订单列表继续支付', icon: 'none' })
      setTimeout(goOrders, 1200)
      return
    }
    // 微信回调可能丢，主动查一次单把本地状态同步过来
    await queryOrderPayStatus(created.orderId)
    done('支付成功')
  } catch (e) {
    // 失败信息由 request 层统一 toast，留在本页让用户重试
    Taro.hideLoading()
  } finally {
    submitting.value = false
  }
}

function done(title: string) {
  Taro.hideLoading()
  Taro.showToast({ title, icon: 'success' })
  setTimeout(goOrders, 600)
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

/* 本页新增样式；原有样式在下方样式块里 */

.state {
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

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: r(38);
    margin-top: r(16);
    padding: 0 r(28);
    border-radius: r(19);
    background: var(--p);
    font-size: r(14);
    font-weight: 500;
    color: #ffffff;

    &--tap {
      background: #0a55be;
    }
  }
}

.tip__retry {
  margin-left: auto;
  padding-left: r(12);
  flex: none;
  font-weight: 600;
  color: var(--p);
}

.cp--tap {
  opacity: 0.7;
}

.bar__btn--off {
  background: #cbd5e1;
}

.rest {
  padding: r(10) r(12);
  border-radius: r(10);
  background: var(--bg);

  &__h {
    display: block;
    font-size: r(12);
    color: var(--n500);
  }

  &__opts {
    display: flex;
    gap: r(8);
    margin-top: r(8);
  }

  &__o {
    height: r(30);
    padding: 0 r(14);
    border-radius: r(15);
    background: #ffffff;
    border: 1rpx solid var(--line);
    font-size: r(12);
    color: var(--n700);
    display: flex;
    align-items: center;

    &--on {
      border-color: var(--p);
      background: var(--p-soft);
      color: var(--p);
      font-weight: 500;
    }
  }
}

.sheet {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;

  &__mask {
    position: absolute;
    inset: 0;
    background: rgba(15, 23, 42, 0.45);
  }

  &__body {
    position: relative;
    max-height: 70vh;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    border-radius: r(20) r(20) 0 0;
    padding-bottom: constant(safe-area-inset-bottom);
    padding-bottom: env(safe-area-inset-bottom);
  }

  &__hd {
    position: relative;
    flex: none;
    height: r(48);
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 1rpx solid var(--line);
  }

  &__t {
    font-size: r(15);
    font-weight: 600;
    color: var(--n900);
  }

  &__close {
    position: absolute;
    right: r(14);
    top: 50%;
    transform: translateY(-50%);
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

  &__list {
    flex: 1;
    min-height: 0;
    padding: r(6) r(16) r(12);
  }
}

.cpn {
  display: flex;
  align-items: center;
  gap: r(10);
  padding: r(12) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-child {
    border-bottom: 0;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__n {
    display: block;
    font-size: r(14);
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(2);
    font-size: r(12);
    color: var(--n500);
  }

  &__empty {
    display: block;
    padding: r(24) 0;
    text-align: center;
    font-size: r(13);
    color: var(--n400);
  }
}
</style>

<style lang="scss">
@use '../../styles/var.scss' as *;

.page {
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

.body {
  padding: r(12) r(12) 0;
}

.card {
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);
  padding: r(14);

  & + & {
    margin-top: r(10);
  }

  &__h {
    display: flex;
    align-items: center;
    gap: r(6);
  }

  &__t {
    font-size: r(14);
    font-weight: 600;
    color: var(--n900);
  }
}

/* 配送方式 */
.seg2 {
  display: flex;
  padding: r(4);
  margin-bottom: r(10);
  border-radius: r(12);
  background: #ffffff;
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  &__i {
    flex: 1;
    height: r(34);
    border-radius: r(9);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(13);
    color: var(--n500);

    &--on {
      background: var(--p);
      color: #ffffff;
      font-weight: 600;
    }
  }
}

/* 地址 */
.addr {
  display: flex;
  align-items: flex-start;
  gap: r(10);

  &--tap {
    opacity: 0.75;
  }

  &__ic {
    width: r(36);
    height: r(36);
    border-radius: r(18);
    background: var(--p-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;

    &--gray {
      background: #f1f5f9;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__t {
    display: block;
    font-size: r(14);
    font-weight: 600;
    line-height: 1.5;
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(3);
    font-size: r(11);
    line-height: 1.6;
    color: var(--n500);
  }
}

.link {
  flex: none;
  font-size: r(11);
  color: var(--p);
  padding: r(2) 0;
}

.grid2 {
  display: flex;
  gap: r(10);
  margin-top: r(14);
}

.fld {
  flex: 1;
  min-width: 0;

  &__k {
    display: block;
    font-size: r(11);
    color: var(--n500);
  }

  &__v {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: r(4);
    height: r(36);
    margin-top: r(5);
    padding: 0 r(10);
    border-radius: r(9);
    border: 1rpx solid var(--line);
    font-size: r(13);
    color: var(--n900);
  }
}

.mini {
  display: flex;
  height: r(36);
  margin-top: r(5);
  padding: r(2);
  border-radius: r(9);
  background: #f1f5f9;

  &__i {
    flex: 1;
    border-radius: r(7);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(12);
    color: var(--n500);

    &--on {
      background: #ffffff;
      color: var(--p);
      font-weight: 600;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }
  }
}

.tip {
  margin-top: r(10);
  padding: r(8) r(10);
  border-radius: r(8);
  font-size: r(11);
  line-height: 1.6;

  &--warn {
    background: var(--warn-soft);
    color: #7c3d06;
  }

  &--ok {
    background: var(--acc-soft);
    color: #0b6b60;
  }
}

/* 商品 */
.goods {
  display: flex;
  align-items: center;
  gap: r(10);

  & + & {
    margin-top: r(12);
    padding-top: r(12);
    border-top: 1rpx solid var(--line);
  }

  &__ic {
    width: r(46);
    height: r(46);
    border-radius: r(10);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__n {
    display: block;
    font-size: r(13);
    font-weight: 500;
    line-height: 1.5;
    color: var(--n900);
  }

  &__p {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }
}

/* 步进器 */
.step {
  display: flex;
  align-items: center;
  gap: r(6);
  flex: none;

  &__b {
    width: r(24);
    height: r(24);
    border-radius: r(12);
    border: 1rpx solid #bcd6fb;
    display: flex;
    align-items: center;
    justify-content: center;

    &--plus {
      background: var(--p);
      border-color: var(--p);
    }

    &--acc {
      border-color: #a9d9d0;
    }

    &--accfill {
      background: var(--acc);
      border-color: var(--acc);
    }

    &--tap {
      opacity: 0.7;
    }
  }

  &__n {
    min-width: r(16);
    text-align: center;
    font-size: r(13);
    font-weight: 600;
    color: var(--n900);
  }
}

/* 空桶 */
.row {
  display: flex;
  align-items: center;
  gap: r(10);
  margin-top: r(12);

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__t {
    display: block;
    font-size: r(13);
    color: var(--n700);
  }

  &__s {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: var(--n400);
  }
}

.dep {
  display: flex;
  margin-top: r(12);
  padding: r(10) 0;
  border-radius: r(10);
  background: var(--acc-soft);

  &__i {
    flex: 1;
    text-align: center;
  }

  &__v {
    display: block;
    font-size: r(16);
    font-weight: 600;
    color: #0b6b60;
  }

  &__k {
    display: block;
    margin-top: r(2);
    font-size: r(10);
    color: #3f7d75;
  }

  &__note {
    display: block;
    margin-top: r(8);
    font-size: r(11);
    line-height: 1.6;
    color: var(--n400);
  }
}

/* 时段 */
.slots {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: r(8);
  margin-top: r(10);
}

.slot {
  padding: r(8) r(4);
  border-radius: r(9);
  border: 1rpx solid var(--line);
  text-align: center;

  &--on {
    border-color: var(--p);
    background: var(--p-soft);
  }

  &--off {
    border-color: #eef2f7;
    background: #fafbfc;
  }

  &__t {
    display: block;
    font-size: r(12);
    color: var(--n700);
  }

  &--on &__t {
    color: var(--p);
    font-weight: 600;
  }

  &--off &__t {
    color: #cbd5e1;
  }

  &__s {
    display: block;
    margin-top: r(2);
    font-size: r(10);
    color: var(--n400);
  }

  &--off &__s {
    color: #dbe3ec;
  }
}

.note {
  width: 100%;
  height: r(60);
  margin-top: r(10);
  padding: r(9) r(10);
  border-radius: r(9);
  border: 1rpx solid var(--line);
  font-size: r(12);
  line-height: 1.6;
  color: var(--n700);

  &__ph {
    color: #b6c0ce;
  }
}

/* 支付 */
.pays {
  margin-top: r(6);
}

.pay {
  display: flex;
  align-items: center;
  gap: r(10);
  padding: r(11) 0;
  border-bottom: 1rpx solid var(--line);

  &--off {
    opacity: 0.45;
  }

  &__ic {
    width: r(30);
    height: r(30);
    border-radius: r(9);
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;

    &--amber {
      background: #fdf3e4;
    }

    &--blue {
      background: var(--p-soft);
    }

    &--green {
      background: #e8f7ee;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__t {
    display: block;
    font-size: r(13);
    color: var(--n900);
  }

  &__s {
    display: block;
    margin-top: r(1);
    font-size: r(11);
    color: var(--n400);

    &--warn {
      color: #d92d20;
    }
  }
}

/* 单选（支付方式 / 水票批次共用） */
.radio {
  width: r(18);
  height: r(18);
  border-radius: r(9);
  border: 2rpx solid #cbd5e1;
  flex: none;
  position: relative;

  &--on {
    border-color: var(--p);

    &::after {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: r(9);
      height: r(9);
      margin: r(-4.5) 0 0 r(-4.5);
      border-radius: r(5);
      background: var(--p);
    }
  }

  &--sm {
    width: r(16);
    height: r(16);
    border-radius: r(8);

    &.radio--on::after {
      width: r(7);
      height: r(7);
      margin: r(-3.5) 0 0 r(-3.5);
    }
  }
}

/* 水票批次 */
.tks {
  margin: r(8) 0 0;
  padding: r(10);
  border-radius: r(10);
  background: #f8fafc;

  &__h {
    display: block;
    font-size: r(10);
    line-height: 1.6;
    color: var(--n400);
  }
}

.tk {
  display: flex;
  align-items: center;
  gap: r(8);
  margin-top: r(8);
  padding: r(9);
  border-radius: r(9);
  border: 1rpx solid var(--line);
  background: #ffffff;

  &--on {
    border-color: var(--p);
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__n {
    display: block;
    font-size: r(12);
    font-weight: 600;
    color: var(--n900);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__s {
    display: block;
    margin-top: r(2);
    font-size: r(10);
    color: var(--n400);
  }

  &__tg {
    flex: none;
    height: r(18);
    padding: 0 r(5);
    border-radius: r(3);
    font-size: r(10);
    line-height: r(18);

    &--ok {
      background: #e9f6ee;
      color: #15803d;
    }

    &--warn {
      background: #fdf3e4;
      color: #b45309;
    }
  }
}

/* 优惠券 */
.cp {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: r(8);
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1rpx solid var(--line);

  &__l {
    display: flex;
    align-items: center;
    gap: r(5);
  }

  &__t {
    font-size: r(13);
    color: var(--n700);
  }

  &__v {
    font-size: r(12);
    color: #d92d20;

    &--off {
      color: var(--n400);
    }
  }
}

/* 费用明细 */
.fee {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: r(3) 0;

  &__k {
    font-size: r(12);
    color: var(--n500);
  }

  &__v {
    font-size: r(12);
    color: var(--n900);

    &--green {
      color: #15803d;
    }

    &--red {
      color: #d92d20;
    }
  }
}

.safe-pad {
  height: r(100);
  margin-bottom: constant(safe-area-inset-bottom);
  margin-bottom: env(safe-area-inset-bottom);
}

/* 底栏 */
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
    display: flex;
    align-items: center;
    gap: r(12);
    padding: r(9) r(16);
  }

  &__l {
    flex: 1;
    min-width: 0;
  }

  &__row {
    display: flex;
    align-items: baseline;
    gap: r(5);
  }

  &__k {
    font-size: r(11);
    color: var(--n500);
  }

  &__v {
    font-size: r(20);
    font-weight: 600;
    color: #d92d20;
  }

  &__h {
    display: block;
    margin-top: r(1);
    font-size: r(10);
    color: var(--n400);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__btn {
    flex: none;
    height: r(44);
    padding: 0 r(26);
    border-radius: r(22);
    background: var(--p);
    color: #ffffff;
    font-size: r(15);
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;

    &--tap {
      background: #0a55be;
    }
  }
}
</style>
