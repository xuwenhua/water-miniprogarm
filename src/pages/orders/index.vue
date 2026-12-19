<template>
  <view class="orders">
    <view class="hd" :style="'padding-top:' + statusBarHeight + 'px'">
      <view class="hd__bar" :style="'height:' + navBarHeight + 'px'">
        <text class="hd__title">我的订单</text>
      </view>
      <scroll-view class="tabs" :scroll-x="true" :show-scrollbar="false">
        <view
          v-for="f in FILTERS"
          :key="f.key"
          class="tab"
          :class="{ 'tab--on': filter === f.key }"
          hover-class="tab--tap"
          :hover-stay-time="60"
          @tap="pickFilter(f.key)"
        >
          <text>{{ f.name }}</text>
        </view>
      </scroll-view>
    </view>

    <view class="list">
      <view class="list__inner">
        <!-- 未登录：requireSession 失败，不发任何请求 -->
        <view v-if="needLogin" class="state">
          <view class="state__ic">
            <AppIcon name="user" :size="34" color="#1677FF" :stroke="1.9" />
          </view>
          <text class="state__t">请先登录</text>
          <text class="state__d">登录后即可查看你的订单</text>
          <view class="state__btn" hover-class="state__btn--tap" @tap="goMine">
            <text>去登录</text>
          </view>
        </view>

        <!-- 首屏 / 切 tab 的加载中 -->
        <view v-else-if="loading" class="state">
          <text class="state__t">订单加载中…</text>
        </view>

        <!-- 接口失败：没有 mock 兜底，只能重试 -->
        <view v-else-if="error" class="state">
          <view class="state__ic">
            <AppIcon name="list" :size="34" color="#1677FF" :stroke="1.9" />
          </view>
          <text class="state__t">加载失败</text>
          <text class="state__d">{{ error }}</text>
          <view class="state__btn" hover-class="state__btn--tap" @tap="reload">
            <text>重试</text>
          </view>
        </view>

        <!-- 空列表 -->
        <view v-else-if="!list.length" class="empty">
          <view class="empty__ic">
            <AppIcon name="list" :size="36" color="#1677FF" :stroke="1.9" />
          </view>
          <text class="empty__t">{{ emptyText[0] }}</text>
          <text class="empty__d">{{ emptyText[1] }}</text>
          <view class="empty__btn" hover-class="empty__btn--tap" @tap="goHome">
            <text>去下单</text>
          </view>
        </view>

        <template v-else>
          <view
            v-for="o in list"
            :key="o.id"
            class="ocard"
            hover-class="ocard--tap"
            @tap="goDetail(o)"
          >
            <view class="ocard__top">
              <view class="ocard__no">
                <AppIcon name="doc" :size="13" color="#94A3B8" :stroke="1.7" />
                <text class="ocard__no-k">订单号</text>
                <text class="ocard__no-v">{{ o.orderNo }}</text>
              </view>
              <text class="ost" :class="'ost--' + stateClass(o.state)">{{ o.stateDesc }}</text>
            </view>

            <view class="ocard__goods">
              <view class="gthumb">
                <image v-if="thumbOf(o)" class="gthumb__img" :src="thumbOf(o)" mode="aspectFill" />
                <AppIcon v-else name="drop" :size="32" color="#1668F0" :stroke="2" />
              </view>
              <view class="ocard__ginfo">
                <text class="gname">{{ goodsTitle(o) }}</text>
                <view class="gmeta">
                  <view class="mtag" :class="'mtag--' + (isPickup(o) ? 'pickup' : 'delivery')">
                    <AppIcon
                      :name="isPickup(o) ? 'store' : 'truck'"
                      :size="12"
                      :color="isPickup(o) ? '#C2410C' : '#1677FF'"
                      :stroke="1.8"
                    />
                    <text>{{ modeText(o) }}</text>
                  </view>
                  <text class="gqty">共 {{ o.totalNum }} 件</text>
                </view>
              </view>
              <view class="ocard__pay">
                <text class="ocard__pay-k">实付</text>
                <text class="ocard__pay-v">¥{{ money(o.actualAmount) }}</text>
              </view>
            </view>

            <!-- 列表接口只给 discountAmount（总优惠），没有优惠明细 -->
            <view v-if="Number(o.discountAmount) > 0" class="ocard__cut">
              <AppIcon name="percent" :size="13" color="#E0354B" :stroke="1.7" />
              <text class="ocard__cut-t">已优惠 ¥{{ money(o.discountAmount) }}</text>
            </view>

            <view class="ocard__info">
              <view class="iline">
                <AppIcon name="store" :size="13" color="#1677FF" :stroke="1.8" />
                <text class="ik">服务网点</text>
                <text class="iv iv--strong">{{ o.pointName }}</text>
              </view>
              <view v-if="o.address" class="iline">
                <AppIcon name="pin" :size="13" color="#1677FF" :stroke="1.8" />
                <text class="iv">{{ o.address }}</text>
              </view>
              <view class="itime">
                <AppIcon name="clock" :size="12" color="#94A3B8" :stroke="1.8" />
                <text>下单 {{ fmtTime(o.createTime) }}</text>
              </view>
            </view>

            <view v-if="actionsOf(o).length" class="ocard__ops">
              <view
                v-for="a in actionsOf(o)"
                :key="a.key"
                class="op"
                :class="{ 'op--primary': a.primary }"
                hover-class="op--tap"
                @tap.stop="onAction(a.key, o)"
              >
                <text>{{ a.label }}</text>
              </view>
            </view>
          </view>

          <view class="more">
            <text v-if="loadingMore">加载中…</text>
            <text v-else-if="!hasMore">没有更多了</text>
          </view>
        </template>
      </view>
    </view>

    <!-- 评价弹层：后端只有 evaluateOrder 一个评价接口，页面内自建 -->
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

    <TabBar active="orders" />
  </view>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import Taro, { useDidShow, useReachBottom, useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'
import { getNavLayout } from '../../utils/layout'
import { brandHotline, loadBrand } from '../../services/brand'
import { requireSession } from '../../services/auth'
import {
  cancelOrder,
  evaluateOrder,
  getMyOrders,
  type MyOrder,
  type OrderState,
  type OrderTab,
} from '../../services/api'

const { statusBarHeight, navBarHeight } = getNavLayout()

/** tab key 沿用原有（我的页面也是按这些 key 跳进来的），只把查询条件换成后端参数 */
type FilterKey = 'all' | 'unpaid' | 'pending' | 'delivering' | 'pickup' | 'done' | 'aftersale'

const FILTERS: Array<{ key: FilterKey; name: string }> = [
  { key: 'all', name: '全部' },
  { key: 'unpaid', name: '待支付' },
  { key: 'pending', name: '待接单' },
  { key: 'delivering', name: '配送中' },
  { key: 'pickup', name: '待自取' },
  { key: 'done', name: '已完成' },
  // 后端没有「待评价」与「售后」两个独立维度，refund 标签只覆盖退款，所以文案改成售后退款
  { key: 'aftersale', name: '售后退款' },
]

/**
 * 页面 tab → 后端 myOrders 查询条件。
 * - all / pending / delivering / pickup / finished / refund 走 tab 标签；
 * - 待支付后端没有对应 tab，只能用 state=0 精确查（tab 不传时 state 才生效）。
 */
const QUERY_MAP: Record<FilterKey, { tab?: OrderTab; state?: OrderState }> = {
  all: { tab: 'all' },
  unpaid: { state: '0' },
  pending: { tab: 'pending' },
  delivering: { tab: 'delivering' },
  pickup: { tab: 'pickup' },
  done: { tab: 'finished' },
  aftersale: { tab: 'refund' },
}

const PAGE_SIZE = 10
/** 品牌客服电话没配时的回退值（唯一的硬编码号码） */
const FALLBACK_HOTLINE = '4008206611'

const router = useRouter()
/** 从「我的 → 我的订单」带状态进来时，直接定位到对应筛选 */
const rawSt = String(router.params?.st || '')
const filter = ref<FilterKey>(FILTERS.some((f) => f.key === rawSt) ? (rawSt as FilterKey) : 'all')

/* ---------------- 列表数据 ---------------- */

const list = ref<MyOrder[]>([])
/** 下一页页码；后端 pageNum 从 1 开始 */
const nextPage = ref(1)
const hasMore = ref(false)
const loading = ref(true)
const loadingMore = ref(false)
const error = ref('')
const needLogin = ref(false)

/** 切换 tab 时作废上一次请求，避免旧 tab 的结果覆盖新 tab */
let reqSeq = 0

async function load(reset: boolean) {
  if (reset) {
    reqSeq += 1
    loading.value = true
    error.value = ''
  } else {
    // 触底：没有更多 / 正在请求 / 首屏还在加载时都不再发请求
    if (!hasMore.value || loading.value || loadingMore.value) return
    loadingMore.value = true
  }

  const my = reqSeq
  const query = QUERY_MAP[filter.value]
  const pageNum = reset ? 1 : nextPage.value

  try {
    const res = await getMyOrders({ ...query, pageNum, pageSize: PAGE_SIZE })
    if (my !== reqSeq) return
    if (!res) {
      // requestOrNull 返回 null 即失败：没有本地 mock 兜底，直接进错误态
      if (reset) {
        list.value = []
        hasMore.value = false
        error.value = '订单加载失败，请稍后重试'
      } else {
        Taro.showToast({ title: '加载失败，请重试', icon: 'none' })
      }
      return
    }

    const rows = Array.isArray(res.rows) ? res.rows : []
    if (reset) {
      list.value = rows
    } else {
      // 追加时按 id 去重，防止翻页期间数据顺序变动造成重复卡片
      const seen = new Set(list.value.map((o) => o.id))
      list.value = [...list.value, ...rows.filter((o) => !seen.has(o.id))]
    }

    const pages = Number(res.pages) || 0
    hasMore.value = rows.length > 0 && (pages > 0 ? pageNum < pages : rows.length >= PAGE_SIZE)
    if (hasMore.value) nextPage.value = pageNum + 1
  } finally {
    if (my === reqSeq) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

/** 进入页面 / 从详情返回都重新拉第一页，保证取消、支付、评价后的状态是最新的 */
async function init() {
  const ok = await requireSession()
  if (!ok) {
    needLogin.value = true
    loading.value = false
    return
  }
  needLogin.value = false
  await load(true)
}

function reload() {
  load(true)
}

useDidShow(() => {
  init()
})

useReachBottom(() => {
  load(false)
})

onMounted(() => {
  loadBrand()
})

function pickFilter(key: FilterKey) {
  if (key === filter.value) return
  filter.value = key
  // 切换 tab 从第 1 页重来
  load(true)
}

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

function isPickup(o: MyOrder) {
  return o.deliveryMode === '2'
}

function modeText(o: MyOrder) {
  return o.deliveryModeDesc || (isPickup(o) ? '到店自取' : '送货上门')
}

/** 首个商品图；没有图就用占位图标 */
function thumbOf(o: MyOrder) {
  return o.items && o.items.length ? o.items[0].goodsImg || '' : ''
}

function goodsTitle(o: MyOrder) {
  const items = o.items || []
  if (!items.length) return '订单商品'
  return items.length === 1 ? items[0].goodsName : `${items[0].goodsName} 等 ${items.length} 种商品`
}

/** 状态徽标配色：沿用原有 6 套色，新增待支付 */
function stateClass(s: OrderState) {
  switch (s) {
    case '0':
      return 'unpaid'
    case '1':
    case '2':
      return 'pending'
    case '3':
      return 'delivering'
    case '4':
      return 'done'
    case '5':
      return 'cancelled'
    default:
      // 6 退款中 7 已退款
      return 'aftersale'
  }
}

/** 空态按当前筛选给不同说明，避免「点了待支付进去看到叫一桶水」的错位感 */
const EMPTY_TEXT: Record<FilterKey, [string, string]> = {
  all: ['暂无订单', '叫一桶好水，最快 30 分钟送到家'],
  unpaid: ['暂无待支付订单', '下单后未完成付款的订单会出现在这里'],
  pending: ['暂无待接单订单', '已支付、等待网点接单的订单会出现在这里'],
  delivering: ['暂无配送中的订单', '配送员接单后可查看订单详情'],
  pickup: ['暂无待自取的订单', '到店自取的订单会出现在这里'],
  done: ['暂无已完成的订单', '完成的订单支持一键复购'],
  aftersale: ['暂无售后订单', '退款中 / 已退款的订单会出现在这里'],
}

const emptyText = computed(() => EMPTY_TEXT[filter.value] || EMPTY_TEXT.all)

/* ---------------- 按钮与动作 ---------------- */

interface OrderAction {
  key: string
  label: string
  primary?: boolean
}

/**
 * 按后端 state 给按钮。
 * 后端没有催单、售后申请接口，所以原「催单」「申请售后」去掉；
 * 取消订单后端只允许 state=0，所以也只有待支付才给取消。
 */
function actionsOf(o: MyOrder): OrderAction[] {
  switch (o.state) {
    case '0':
      return [
        { key: 'cancel', label: '取消订单' },
        { key: 'pay', label: '去支付', primary: true },
      ]
    case '1':
    case '2':
      return [{ key: 'service', label: '联系客服' }]
    case '3':
      return o.deliverymanPhone ? [{ key: 'courier', label: '联系配送员', primary: true }] : []
    case '4':
      return o.evaluated !== true
        ? [{ key: 'review', label: '评价', primary: true }]
        : [{ key: 'again', label: '再来一单', primary: true }]
    default:
      // 5 已取消 6 退款中 7 已退款
      return [{ key: 'again', label: '再来一单', primary: true }]
  }
}

function goDetail(o: MyOrder) {
  // 详情接口入参是订单ID（id），不是订单号
  Taro.navigateTo({ url: `/pages/order-detail/index?id=${o.id}` })
}

function goHome() {
  Taro.reLaunch({ url: '/pages/index/index' })
}

function goMine() {
  Taro.navigateTo({ url: '/pages/mine/index' })
}

function callPhone(phone: string) {
  Taro.makePhoneCall({ phoneNumber: phone }).catch(() => {})
}

function callService() {
  callPhone(brandHotline.value || FALLBACK_HOTLINE)
}

function onAction(key: string, o: MyOrder) {
  if (key === 'pay') {
    // 支付要选微信 / 余额，统一在详情页里做
    goDetail(o)
    return
  }
  if (key === 'service') {
    callService()
    return
  }
  if (key === 'courier') {
    if (o.deliverymanPhone) callPhone(o.deliverymanPhone)
    return
  }
  if (key === 'cancel') {
    confirmCancel(o)
    return
  }
  if (key === 'review') {
    openEval(o)
    return
  }
  if (key === 'again') {
    Taro.navigateTo({ url: '/pages/goods/index' })
  }
}

async function confirmCancel(o: MyOrder) {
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
    // 状态由后端决定，成功后重新拉当前列表
    await load(true)
  } catch (e) {
    // request 层已 toast 服务端 message（如已支付订单只能联系商家退款）
  }
}

/* ---------------- 评价弹层 ---------------- */

const showEval = ref(false)
const evalOrderId = ref('')
const evalScore = ref(5)
const evalContent = ref('')
const evalSubmitting = ref(false)

function openEval(o: MyOrder) {
  evalOrderId.value = o.id
  evalScore.value = 5
  evalContent.value = ''
  showEval.value = true
}

function closeEval() {
  if (evalSubmitting.value) return
  showEval.value = false
}

async function submitEval() {
  if (evalSubmitting.value) return
  if (evalScore.value < 1 || evalScore.value > 5) {
    Taro.showToast({ title: '请先选择评分', icon: 'none' })
    return
  }
  evalSubmitting.value = true
  try {
    await evaluateOrder({
      orderId: evalOrderId.value,
      score: evalScore.value,
      content: evalContent.value.trim() || undefined,
    })
    Taro.showToast({ title: '评价成功', icon: 'success' })
    showEval.value = false
    await load(true)
  } catch (e) {
    // request 层已 toast 服务端 message（如订单未完成 / 已评价）
  } finally {
    evalSubmitting.value = false
  }
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.orders {
  min-height: 100vh;
  background: var(--bg);
}

.hd {
  position: sticky;
  top: 0;
  z-index: 10;
  background: linear-gradient(90deg, #3d8bff, #1677ff);
  color: #ffffff;
  box-shadow: 0 r(2) r(8) rgba(11, 76, 176, 0.16);
}

.hd__bar {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: r(95);
  padding-right: r(95);
}

.hd__title {
  font-size: r(17);
  font-weight: 600;
  color: #ffffff;
}

.tabs {
  width: 100%;
  white-space: nowrap;
  padding: r(2) r(12) r(10);
  box-sizing: border-box;
}

.tab {
  display: inline-block;
  height: r(28);
  line-height: r(28);
  padding: 0 r(12);
  margin-right: r(6);
  border-radius: r(14);
  background: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.86);
  font-size: r(12);
  vertical-align: top;
  white-space: nowrap;

  &--on {
    background: #ffffff;
    color: #1677ff;
    font-weight: 600;
  }

  &--tap {
    opacity: 0.8;
  }
}

.list__inner {
  padding: r(12) r(12) r(180);
}

.ocard {
  padding: r(14);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  & + & {
    margin-top: r(12);
  }

  &--tap {
    opacity: 0.92;
  }
}

.ocard__top {
  display: flex;
  align-items: center;
  gap: r(8);
  padding-bottom: r(10);
  border-bottom: 1rpx solid var(--line);
}

.ocard__no {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: r(4);
}

.ocard__no-k {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n500);
}

.ocard__no-v {
  flex: 1;
  min-width: 0;
  font-size: r(11);
  font-weight: 600;
  color: var(--n900);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ost {
  flex-shrink: 0;
  height: r(20);
  padding: 0 r(8);
  border-radius: r(10);
  border: 1rpx solid transparent;
  font-size: r(11);
  display: flex;
  align-items: center;

  &--unpaid {
    background: #fff1f0;
    color: #d92d20;
    border-color: #ffd9d6;
  }

  &--delivering {
    background: #e8f3ff;
    color: #0369a1;
    border-color: #cfe6ff;
  }

  &--pending {
    background: #fef6e7;
    color: #b45309;
    border-color: #fbe2b7;
  }

  &--pickup {
    background: #eef0fe;
    color: #4338ca;
    border-color: #dde0fd;
  }

  &--aftersale {
    background: #e9f6ee;
    color: #15803d;
    border-color: #cdebda;
  }

  &--done {
    background: #f1f5f9;
    color: #64748b;
    border-color: #e2e8f0;
  }

  &--cancelled {
    background: #f8fafc;
    color: #94a3b8;
    border-color: #e8edf3;
  }
}

.ocard__goods {
  display: flex;
  gap: r(10);
  margin-top: r(12);
}

.gthumb {
  width: r(56);
  height: r(56);
  border-radius: r(12);
  background: #dde8ff;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.gthumb__img {
  width: 100%;
  height: 100%;
  display: block;
}

.ocard__ginfo {
  flex: 1;
  min-width: 0;
}

.gname {
  font-size: r(13);
  line-height: r(18);
  color: var(--n900);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.gmeta {
  display: flex;
  align-items: center;
  gap: r(8);
  margin-top: r(6);
}

.mtag {
  flex-shrink: 0;
  height: r(20);
  padding: 0 r(7);
  border-radius: r(10);
  border: 1rpx solid transparent;
  display: flex;
  align-items: center;
  gap: r(3);
  font-size: r(10);
  font-weight: 500;

  &--delivery {
    background: #eaf3ff;
    color: #1677ff;
    border-color: #cfe6ff;
  }

  &--pickup {
    background: #fff4ec;
    color: #c2410c;
    border-color: #fbd9c0;
  }
}

.gqty {
  font-size: r(10);
  color: var(--n400);
}

.ocard__pay {
  flex-shrink: 0;
  text-align: right;
}

.ocard__pay-k {
  display: block;
  font-size: r(10);
  color: var(--n400);
}

.ocard__pay-v {
  display: block;
  margin-top: r(3);
  font-size: r(15);
  font-weight: 600;
  color: #1677ff;
  font-variant-numeric: tabular-nums;
}

.ocard__cut {
  display: flex;
  align-items: center;
  gap: r(4);
  margin-top: r(8);
  padding: r(6) r(10);
  border-radius: r(12);
  background: #fff5f5;
  border: 1rpx solid #ffd9d6;
}

.ocard__cut-t {
  flex: 1;
  min-width: 0;
  font-size: r(10);
  color: #d92d20;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.ocard__info {
  margin-top: r(10);
  padding: r(8) r(10);
  border-radius: r(12);
  background: #f8fafc;
  border: 1rpx solid #eef2f7;
}

.iline {
  display: flex;
  align-items: center;
  gap: r(4);
  padding: r(2) 0;
}

.ik {
  flex-shrink: 0;
  font-size: r(11);
  color: var(--n400);
}

.iv {
  flex: 1;
  min-width: 0;
  font-size: r(11);
  color: var(--n500);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  &--strong {
    font-weight: 500;
    color: var(--n700);
  }
}

.itime {
  display: flex;
  align-items: center;
  gap: r(4);
  padding-top: r(2);
  font-size: r(10);
  color: var(--n400);
}

.ocard__ops {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: r(8);
  margin-top: r(10);
  padding-top: r(10);
  border-top: 1rpx solid var(--line);
}

.op {
  height: r(30);
  padding: 0 r(12);
  border-radius: r(15);
  border: 1rpx solid var(--line);
  background: #ffffff;
  color: var(--n700);
  font-size: r(12);
  display: flex;
  align-items: center;

  &--primary {
    border-color: var(--p);
    background: var(--p);
    color: #ffffff;
    font-weight: 500;
  }

  &--tap {
    opacity: 0.75;
  }
}

.more {
  padding: r(14) 0 0;
  text-align: center;
  font-size: r(11);
  color: var(--n400);
  min-height: r(14);
}

/* ---------- 加载中 / 失败 / 未登录 ---------- */
.state {
  margin-top: r(40);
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
  background: #eaf3ff;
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

/* ---------- 空列表 ---------- */
.empty {
  margin-top: r(40);
  padding: r(32) r(16);
  background: #ffffff;
  border-radius: r(16);
  text-align: center;
}

.empty__ic {
  width: r(64);
  height: r(64);
  margin: 0 auto;
  border-radius: r(32);
  background: #eaf3ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty__t {
  display: block;
  margin-top: r(12);
  font-size: r(14);
  font-weight: 600;
  color: var(--n700);
}

.empty__d {
  display: block;
  margin-top: r(4);
  font-size: r(11);
  color: var(--n400);
}

.empty__btn {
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

/* ---------- 评价弹层 ---------- */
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
