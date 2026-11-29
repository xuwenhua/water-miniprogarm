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

    <view class="body">
      <!-- 配送方式 -->
      <view class="seg2">
        <view
          class="seg2__i"
          :class="{ 'seg2__i--on': mode === 'delivery' }"
          @tap="mode = 'delivery'"
        >
          <text>送水上门</text>
        </view>
        <view
          class="seg2__i"
          :class="{ 'seg2__i--on': mode === 'pickup' }"
          @tap="mode = 'pickup'"
        >
          <text>网点自取</text>
        </view>
      </view>

      <!-- 地址 / 自取点 -->
      <view v-if="mode === 'delivery'" class="card">
        <view class="addr" hover-class="addr--tap" @tap="onChangeAddr">
          <view class="addr__ic">
            <AppIcon name="pin" :size="18" color="#0F62D6" :stroke="1.7" />
          </view>
          <view class="addr__main">
            <text class="addr__t">{{ addr.detail }}</text>
            <text class="addr__s">{{ addr.name }} {{ addr.phone }} · {{ station }}配送</text>
          </view>
          <text class="link">更换</text>
        </view>

        <view class="grid2">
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
              <view class="mini__i" :class="{ 'mini__i--on': hasLift }" @tap="hasLift = true">
                <text>有</text>
              </view>
              <view class="mini__i" :class="{ 'mini__i--on': !hasLift }" @tap="hasLift = false">
                <text>无</text>
              </view>
            </view>
          </view>
        </view>

        <view class="tip" :class="liftAmt > 0 ? 'tip--warn' : 'tip--ok'">
          <text>{{ liftTip }}</text>
        </view>
      </view>

      <view v-else class="card">
        <view class="addr">
          <view class="addr__ic addr__ic--gray">
            <AppIcon name="store" :size="18" color="#475569" :stroke="1.7" />
          </view>
          <view class="addr__main">
            <text class="addr__t">{{ station }}（自取点）</text>
            <text class="addr__s">小区南门商业街 12 号 · 营业 07:30–21:00</text>
            <text class="addr__s">下单后生成取件码，请 24 小时内到店领取</text>
          </view>
        </view>
      </view>

      <!-- 商品 -->
      <view class="card">
        <view v-for="it in items" :key="it.id" class="goods">
          <view class="goods__ic" :style="'background:' + tone(it.tone).bg">
            <AppIcon :name="it.icon as IconName" :size="22" :color="tone(it.tone).color" :stroke="1.7" />
          </view>
          <view class="goods__main">
            <text class="goods__n">{{ it.name }}</text>
            <text class="goods__p num">会员价 ¥{{ it.price }} / {{ unitOf(it) }}</text>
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

      <!-- 空桶与押桶 -->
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
            <text class="dep__v num">{{ HELD }}</text>
            <text class="dep__k">已押桶</text>
          </view>
          <view class="dep__i">
            <text class="dep__v num">{{ newDeposit }}</text>
            <text class="dep__k">本单新增押桶</text>
          </view>
          <view class="dep__i">
            <text class="dep__v num">¥{{ UNIT_DEPOSIT }}</text>
            <text class="dep__k">押金/桶</text>
          </view>
        </view>

        <text class="dep__note">
          交回 {{ empty }} 个空桶可抵 {{ empty }} 个押桶，仍需新押 {{ newDeposit }} 个 · ¥{{ depositAmt }}
        </text>
      </view>

      <!-- 时段与备注 -->
      <view class="card">
        <text class="card__t">{{ mode === 'delivery' ? '预约送达时段' : '预计到店自取时间' }}</text>
        <view class="slots">
          <view
            v-for="(s, i) in slots"
            :key="i"
            class="slot"
            :class="{ 'slot--on': slotIdx === i, 'slot--off': s.full }"
            @tap="pickSlot(i)"
          >
            <text class="slot__t">{{ s.t }}</text>
            <text class="slot__s">{{ s.s }}</text>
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
            :class="{ 'pay--off': !validTickets.length }"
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

          <view v-if="pay === 'ticket' && validTickets.length" class="tks">
            <text class="tks__h">仅展示与本单商品匹配、且在有效期内的水票，按桶数核销</text>
            <view
              v-for="b in validTickets"
              :key="b.id"
              class="tk"
              :class="{ 'tk--on': tkId === b.id }"
              @tap="tkId = b.id"
            >
              <view class="radio radio--sm" :class="{ 'radio--on': tkId === b.id }" />
              <view class="tk__main">
                <text class="tk__n">{{ b.name }}</text>
                <text class="tk__s">
                  剩余 {{ b.remain }} 次 · 有效期至 {{ b.expire }}{{ daysLeft(b.expire) <= 30 ? '（剩 ' + daysLeft(b.expire) + ' 天）' : '' }}
                </text>
              </view>
              <text class="tk__tg" :class="daysLeft(b.expire) <= 30 ? 'tk__tg--warn' : 'tk__tg--ok'">
                {{ daysLeft(b.expire) <= 30 ? '即将过期' : '可用' }}
              </text>
            </view>
            <view v-if="ticketTip" class="tip tip--warn" style="margin-top: 8px">
              <text>{{ ticketTip }}</text>
            </view>
          </view>

          <view class="pay" @tap="pickPay('balance')">
            <view class="pay__ic pay__ic--blue">
              <AppIcon name="wallet" :size="17" color="#0F62D6" :stroke="1.7" />
            </view>
            <view class="pay__main">
              <text class="pay__t">储值余额</text>
              <text class="pay__s" :class="{ 'pay__s--warn': balanceShort > 0 }">
                {{ balanceShort > 0 ? `余额 ¥${WALLET.balance.toFixed(2)}，还差 ¥${balanceShort.toFixed(2)}` : `可用 ¥${WALLET.balance.toFixed(2)}` }}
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

        <view class="cp">
          <view class="cp__l">
            <AppIcon name="coupon" :size="15" color="#D92D20" :stroke="1.7" />
            <text class="cp__t">优惠券</text>
          </view>
          <text class="cp__v" :class="{ 'cp__v--off': coupon === 0 }">{{ couponText }}</text>
        </view>
      </view>

      <!-- 费用明细 -->
      <view class="card">
        <view class="fee">
          <text class="fee__k">商品金额</text>
          <text class="fee__v num">¥{{ itemsTotal.toFixed(2) }}</text>
        </view>
        <view v-if="useTicket" class="fee">
          <text class="fee__k">水票抵扣</text>
          <text class="fee__v fee__v--green num">-¥{{ ticketAmt.toFixed(2) }}（{{ usedCount }} 桶）</text>
        </view>
        <view class="fee">
          <text class="fee__k">上楼费</text>
          <text class="fee__v num">¥{{ liftAmt.toFixed(2) }}</text>
        </view>
        <view v-if="depositAmt > 0" class="fee">
          <text class="fee__k">新增押桶押金</text>
          <text class="fee__v num">¥{{ depositAmt.toFixed(2) }}</text>
        </view>
        <view class="fee">
          <text class="fee__k">优惠</text>
          <text class="fee__v fee__v--red num">-¥{{ coupon.toFixed(2) }}</text>
        </view>
      </view>

      <view class="safe-pad" />
    </view>

    <view class="bar">
      <view class="bar__inner">
        <view class="bar__l">
          <view class="bar__row">
            <text class="bar__k">合计</text>
            <text class="bar__v num">¥{{ total.toFixed(2) }}</text>
          </view>
          <text class="bar__h">{{ payHint }}</text>
        </view>
        <view class="bar__btn" hover-class="bar__btn--tap" @tap="submit">
          <text>提交订单</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import { tone, type ItemIcon } from '../../mock/orders'
import { ADDRESSES, type Address } from '../../mock/address'
import { TICKET_BATCHES, WALLET, daysLeft, expired } from '../../mock/account'
import { loadTicketBatches } from '../../services/tickets'

const { statusBarHeight, navBarHeight } = getNavLayout()

interface DraftItem {
  id: string
  name: string
  price: number
  qty: number
  cat?: string
  icon: string
  tone: string
}

interface Draft {
  community: string
  station: string
  mode: 'delivery' | 'pickup'
  items: DraftItem[]
  total: number
  discount: number
  payable: number
}

const draft: Draft = Taro.getStorageSync('qq_order_draft') || {
  community: '阳光花园小区',
  station: '阳光花园水站',
  mode: 'delivery',
  items: [
    { id: 'g1', name: '农夫山泉 天然水 18.9L', price: 20, qty: 4, cat: '饮用水', icon: 'drop', tone: 'blue' },
  ],
  total: 80,
  discount: 5,
  payable: 75,
}

type IconName = ItemIcon | 'ticket' | 'barrel' | 'box' | 'store'

const station = draft.station || '阳光花园水站'
const items = ref<DraftItem[]>(draft.items.map((it) => ({ ...it })))
const mode = ref<'delivery' | 'pickup'>(draft.mode === 'pickup' ? 'pickup' : 'delivery')

/* ---------------- 地址与楼层 ---------------- */
const defaultAddr = ADDRESSES.find((a) => a.isDefault) || ADDRESSES[0]
const addr = ref<Address>(defaultAddr)

const FLOORS = ['1 楼', '2 楼', '3 楼', '4 楼', '5 楼', '6 楼', '7 楼及以上']
const floorIdx = ref(Math.min(Math.max(addr.value.floor, 1), 7) - 1)
const hasLift = ref(addr.value.hasLift)

/** 从地址页选完回来，同步楼层与电梯：这两项在地址里维护才是准的 */
useDidShow(() => {
  const picked = Taro.getStorageSync('qq_addr_pick') as Address | ''
  if (!picked) return
  Taro.removeStorageSync('qq_addr_pick')
  addr.value = picked
  floorIdx.value = Math.min(Math.max(picked.floor, 1), 7) - 1
  hasLift.value = picked.hasLift
})

function onChangeAddr() {
  Taro.navigateTo({ url: '/pages/address/index?select=1' })
}

function onFloorChange(e: any) {
  floorIdx.value = Number(e.detail.value)
}

/* ---------------- 商品与数量 ---------------- */
const isWater = (it: DraftItem) => it.cat === '饮用水' || !it.cat
const unitOf = (it: DraftItem) => (isWater(it) ? '桶' : '份')

/** 需要实际送水的桶数，上楼费和押桶都按它算 */
const barrels = computed(() => items.value.reduce((s, it) => s + (isWater(it) ? it.qty : 0), 0))

const itemsTotal = computed(() => items.value.reduce((s, it) => s + it.price * it.qty, 0))

const HELD = 3
const UNIT_DEPOSIT = 30
const empty = ref(Math.min(2, barrels.value))

function changeQty(it: DraftItem, d: number) {
  const next = it.qty + d
  if (next < 1) {
    Taro.showToast({ title: '至少保留 1 件，不需要可返回删掉', icon: 'none' })
    return
  }
  it.qty = next
  // 桶数减少后回收上限跟着收紧，避免出现"收回的比送的多"
  if (empty.value > Math.min(HELD, barrels.value)) empty.value = Math.min(HELD, barrels.value)
}

/* ---------------- 空桶与押桶 ---------------- */
const newDeposit = computed(() => Math.max(0, barrels.value - empty.value))
const depositAmt = computed(() => newDeposit.value * UNIT_DEPOSIT)

function changeEmpty(d: number) {
  const next = empty.value + d
  const max = Math.min(HELD, barrels.value)
  if (next < 0) return
  if (next > max) {
    Taro.showToast({ title: `最多交回 ${max} 个空桶`, icon: 'none' })
    return
  }
  empty.value = next
}

/* ---------------- 时段 ---------------- */
const slots = [
  { t: '尽快送达', s: '约 30 分钟', full: false },
  { t: '今天', s: '12:00–14:00', full: false },
  { t: '今天', s: '17:00–19:00', full: false },
  { t: '明天', s: '08:00–10:00', full: false },
  { t: '明天', s: '10:00–12:00', full: false },
  { t: '今天', s: '09:00 已满', full: true },
]
const slotIdx = ref(0)
const note = ref('家里有宝宝，请敲门不要按门铃')

function pickSlot(i: number) {
  if (slots[i].full) {
    Taro.showToast({ title: '该时段已约满，请换一个', icon: 'none' })
    return
  }
  slotIdx.value = i
}

/* ---------------- 水票与支付 ---------------- */
/** 可用批次：先用本地兜底渲染，拿到接口数据后替换（核销价按批次均价折算） */
const ticketBatches = ref(TICKET_BATCHES)

/** 水票名里的品牌词，用于和本单商品名做匹配（「农夫山泉 18.9L 水票」→「农夫山泉」） */
const brandKey = (name: string) => name.replace(/\s*水票$/, '').trim().split(/[\s　]/)[0]

const validTickets = computed(() => {
  const goodsNames = items.value.filter(isWater).map((it) => it.name)
  const list = ticketBatches.value.filter((b) => b.remain > 0 && !expired(b.expire))
  // 本单没有桶装水（只买水票/箱装）时不做规格过滤，避免全被隐藏
  const matched = goodsNames.length
    ? list.filter((b) => goodsNames.some((n) => n.includes(brandKey(b.name))))
    : list
  return matched.sort((a, b) => a.expire.localeCompare(b.expire))
})

const tkId = ref(validTickets.value.length === 1 ? validTickets.value[0].id : '')

// 接口批次到达后替换兜底数据；只有一个可用批次时自动选中，少点一次
loadTicketBatches().then((list) => {
  if (!list?.length) return
  ticketBatches.value = list
  const avail = list.filter((b) => b.remain > 0 && !expired(b.expire))
  if (!tkId.value && avail.length === 1) tkId.value = avail[0].id
})
const pickedBatch = computed(() => validTickets.value.find((b) => b.id === tkId.value) || null)

const pay = ref<'ticket' | 'balance' | 'wechat'>('wechat')

/** 水票只抵商品金额，不抵上楼费和押金 */
const usedCount = computed(() =>
  pay.value === 'ticket' && pickedBatch.value
    ? Math.min(barrels.value, pickedBatch.value.remain)
    : 0,
)

const ticketAmt = computed(() =>
  pickedBatch.value ? usedCount.value * pickedBatch.value.pricePer : 0,
)

const useTicket = computed(() => usedCount.value > 0)

function pickPay(k: 'ticket' | 'balance' | 'wechat') {
  if (k === 'ticket' && !validTickets.value.length) {
    Taro.showToast({ title: '本单没有可核销的水票，可先用其他方式支付', icon: 'none' })
    return
  }
  // 默认选到期最近的批次：先到期先用，避免放着过期
  if (k === 'ticket' && !tkId.value) tkId.value = validTickets.value[0].id
  pay.value = k
}

const ticketHint = computed(() => {
  if (!validTickets.value.length) return '暂无可用水票'
  const total = validTickets.value.reduce((s, b) => s + b.remain, 0)
  return `可用 ${total} 次 · ${validTickets.value.length} 个批次`
})

/** 三种提示：余量不足 / 有更该先用的批次 / 正常 */
const ticketTip = computed(() => {
  const b = pickedBatch.value
  if (!b || pay.value !== 'ticket') return ''
  const need = barrels.value
  const texts: string[] = []
  if (b.remain < need) {
    texts.push(
      `该水票剩余 ${b.remain} 次，少于本单 ${need} 桶，本次仅抵扣 ${b.remain} 桶，剩余 ${need - b.remain} 桶按商品价另付`,
    )
  }
  const near = validTickets.value.filter((x) => daysLeft(x.expire) <= 30)
  if (near.length && !near.some((x) => x.id === b.id)) {
    texts.push(`另有 ${near.length} 个批次即将过期，建议优先使用「${near[0].name}」`)
  }
  if (!texts.length) texts.push(`本单核销 ${usedCount.value} 次，抵扣后剩余 ${b.remain - usedCount.value} 次`)
  return texts.join('；')
})

/* ---------------- 费用 ---------------- */
const liftAmt = computed(() => {
  if (mode.value !== 'delivery') return 0
  if (hasLift.value) return 0
  return floorIdx.value + 1 >= 4 ? barrels.value : 0
})

const liftTip = computed(() => {
  if (mode.value !== 'delivery') return '到店自取，免上楼费'
  const floor = floorIdx.value + 1
  if (hasLift.value) return '有电梯，免上楼费'
  if (floor < 4) return `${floor} 楼，4 楼以下免上楼费`
  return `无电梯 ${FLOORS[floorIdx.value]}，上楼费 ¥1/桶（${barrels.value} 桶 +¥${barrels.value}）`
})

/** 满 40 减 3；水票抵扣不与优惠券同享 */
const coupon = computed(() => (itemsTotal.value >= 40 && pay.value !== 'ticket' ? 3 : 0))

const couponText = computed(() => {
  if (coupon.value > 0) return '满 40 减 3（品牌券）'
  if (pay.value === 'ticket') return '水票抵扣不与优惠券同享'
  return '未满足满 40 减 3'
})

const goodsPay = computed(() =>
  useTicket.value ? Math.max(0, itemsTotal.value - ticketAmt.value) : itemsTotal.value,
)

const total = computed(() =>
  Math.max(0, goodsPay.value + liftAmt.value + depositAmt.value - coupon.value),
)

const balanceShort = computed(() => Math.max(0, total.value - WALLET.balance))

const payHint = computed(() => {
  if (pay.value === 'ticket') {
    return useTicket.value
      ? `水票抵扣 ${usedCount.value} 桶，另付 ¥${total.value.toFixed(2)}`
      : '未选择可用水票，请改用其他支付方式'
  }
  if (pay.value === 'balance') {
    return balanceShort.value > 0
      ? `余额不足，还差 ¥${balanceShort.value.toFixed(2)}`
      : `余额支付，支付后剩 ¥${(WALLET.balance - total.value).toFixed(2)}`
  }
  return '微信支付'
})

/* ---------------- 提交 ---------------- */
function goBack() {
  Taro.navigateBack().catch(() => Taro.reLaunch({ url: '/pages/goods/index' }))
}

function submit() {
  if (!items.value.length) {
    Taro.showToast({ title: '购物车为空', icon: 'none' })
    return
  }
  if (pay.value === 'ticket' && !pickedBatch.value) {
    Taro.showToast({ title: '请选择要核销的水票', icon: 'none' })
    return
  }
  if (pay.value === 'balance' && balanceShort.value > 0) {
    Taro.showModal({
      title: '余额不足',
      content: `当前余额 ¥${WALLET.balance.toFixed(2)}，还差 ¥${balanceShort.value.toFixed(2)}，可先充值或改用微信支付。`,
      confirmText: '去充值',
      confirmColor: '#0F62D6',
      cancelText: '改用微信',
    })
      .then((res) => {
        if (res.confirm) Taro.navigateTo({ url: '/pages/wallet/index' })
        else pay.value = 'wechat'
      })
      .catch(() => {})
    return
  }

  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const id = `QQ${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
  const sl = slots[slotIdx.value]

  const payWayMap = { wechat: '微信支付', balance: '余额支付', ticket: '水票核销' } as const
  const payWay =
    pay.value === 'ticket' && total.value > 0
      ? `水票核销 ${usedCount.value} 桶 + 余额`
      : payWayMap[pay.value]

  const order = {
    id,
    st: 'pending',
    stName: '待接单',
    station,
    comm: mode.value === 'pickup' ? `${station}（自取点）` : addr.value.detail,
    mode: mode.value,
    modeName: mode.value === 'pickup' ? '网点自取' : '送水上门',
    addr:
      mode.value === 'pickup'
        ? '下单后生成取件码'
        : `${FLOORS[floorIdx.value]} · ${hasLift.value ? '有电梯' : '无电梯'}`,
    items: items.value.map((it) => ({
      name: it.name,
      qty: it.qty,
      price: it.price,
      icon: it.icon,
      tone: it.tone,
    })),
    pay: Number(total.value.toFixed(2)),
    payWay,
    time: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
    desc: `已支付，等待网点接单 · ${sl.t} ${sl.s}`,
    eta:
      mode.value === 'pickup'
        ? '备货完成后短信通知取件'
        : sl.t === '尽快送达'
          ? '预计 30 分钟内送达'
          : `预计 ${sl.s} 送达`,
    ticketUsed: useTicket.value ? usedCount.value : undefined,
    ticketName: useTicket.value && pickedBatch.value ? pickedBatch.value.name : undefined,
    barrel: {
      should: barrels.value,
      paid: newDeposit.value,
      owe: 0,
      deposit: depositAmt.value,
    },
    note: note.value.trim() || undefined,
  }

  const saved = Taro.getStorageSync('qq_orders') || []
  Taro.setStorageSync('qq_orders', [order, ...saved])
  Taro.removeStorageSync('qq_order_draft')

  // 余额支付就真的扣一次，回「我的」能看到数字变化
  if (pay.value === 'balance') WALLET.balance = Math.max(0, WALLET.balance - total.value)

  Taro.showToast({ title: '下单成功', icon: 'success' })
  setTimeout(() => {
    Taro.redirectTo({ url: '/pages/orders/index' })
  }, 600)
}
</script>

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
