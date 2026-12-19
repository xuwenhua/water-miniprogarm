<template>
  <view class="mine" :style="'padding-top:' + headerHeight + 'px'">
    <view class="nav" :style="'padding-top:' + statusBarHeight + 'px;height:' + headerHeight + 'px'">
      <text class="nav__title">我的</text>
    </view>

    <!-- 主面板：已登录 / 未登录两态 -->
    <view class="profile-card">
      <view class="profile" hover-class="profile--tap" @tap="onProfileTap">
        <view class="profile__avatar" :class="{ 'profile__avatar--guest': !isLogin }">
          <image
            v-if="isLogin && user.avatarUrl"
            class="profile__avatar-img"
            :src="user.avatarUrl"
            mode="aspectFill"
          />
          <AppIcon v-else name="user" :size="26" :color="isLogin ? '#FFFFFF' : 'rgba(255,255,255,0.85)'" :stroke="1.7" />
        </view>
        <view class="profile__main">
          <view class="profile__row">
            <text class="profile__name">{{ isLogin ? user.name : '点击登录' }}</text>
            <text
              v-if="isLogin && user.phone"
              class="profile__phone"
            >{{ user.phone }}</text>
            <text
              v-else-if="isLogin"
              class="profile__phone profile__phone--bind"
              @tap.stop="openEdit"
            >绑定手机号</text>
          </view>
          <text class="profile__member">
            {{ isLogin ? user.member : '登录后查看订单 · 水票 · 押桶' }}
          </text>
        </view>
        <view v-if="isLogin" class="profile__action" hover-class="profile__action--tap" @tap.stop="openEdit">
          <text>编辑</text>
        </view>
        <AppIcon v-else name="chev" :size="16" color="rgba(255,255,255,0.9)" :stroke="1.8" />
      </view>

      <view class="meta">
        <template v-if="isLogin">
          <view class="meta__row">
            <text class="meta__k">最近送水</text>
            <text class="meta__v">{{ user.lastDelivery }}</text>
          </view>
          <view class="meta__row">
            <text class="meta__k">社区网点</text>
            <text class="meta__v">{{ user.community }}</text>
          </view>
        </template>
        <view v-else class="meta__row">
          <text class="meta__k">服务社区</text>
          <text class="meta__v">阳光花园小区 · 登录后自动匹配</text>
        </view>
      </view>

      <view class="assets">
        <view class="assets__item" @tap="onAsset('balance')">
          <text class="assets__num" :class="{ 'assets__num--guest': !isLogin }">{{ isLogin ? assets.balance : '—' }}</text>
          <text class="assets__label">余额(元)</text>
        </view>
        <view class="assets__item" @tap="onAsset('ticket')">
          <text class="assets__num" :class="{ 'assets__num--guest': !isLogin }">{{ isLogin ? assets.tickets : '—' }}</text>
          <text class="assets__label">水票(张)</text>
        </view>
        <view class="assets__item" @tap="onAsset('barrel')">
          <text class="assets__num" :class="{ 'assets__num--guest': !isLogin }">{{ isLogin ? assets.barrels : '—' }}</text>
          <text class="assets__label">押桶(个)</text>
        </view>
        <view class="assets__item" @tap="onAsset('coupon')">
          <text class="assets__num" :class="{ 'assets__num--guest': !isLogin }">{{ isLogin ? assets.coupons : '—' }}</text>
          <text class="assets__label">优惠券</text>
        </view>
      </view>
    </view>

    <!-- 我的订单 -->
    <view class="card">
      <view class="card__head">
        <text class="card__title">我的订单</text>
        <view class="card__more" @tap="onOrders('all')">
          <text>全部订单</text>
        </view>
      </view>
      <view class="orders">
        <view
          v-for="item in ORDER_ENTRIES"
          :key="item.key"
          class="orders__item"
          hover-class="orders__item--tap"
          @tap="onOrders(item.key)"
        >
          <view class="orders__ic">
            <AppIcon
              :name="item.icon"
              :size="24"
              :color="isLogin ? '#1677FF' : '#CBD5E1'"
              :stroke="1.7"
            />
            <view v-if="isLogin && badgeOf(item.key)" class="orders__badge"><text>{{ badgeOf(item.key) }}</text></view>
          </view>
          <text :class="{ 'orders__txt--guest': !isLogin }">{{ item.label }}</text>
        </view>
      </view>
    </view>

    <!-- 功能列表 -->
    <view class="card card--list">
      <view
        v-for="item in MENU"
        :key="item.key"
        class="row"
        hover-class="row--tap"
        @tap="onMenu(item.key)"
      >
        <AppIcon :name="item.icon" :size="20" :color="item.color" :stroke="1.7" />
        <text class="row__label">{{ item.key === 'service' && hotline ? item.label + ' ' + hotline : item.label }}</text>
        <AppIcon name="chev" :size="14" color="#CBD5E1" :stroke="1.8" />
      </view>
    </view>

    <!-- 退出登录：仅登录态显示，独立按钮不藏在编辑资料里 -->
    <view v-if="isLogin" class="logout" hover-class="logout--tap" @tap="confirmLogout">
      <text>退出登录</text>
    </view>

    <!-- 登录面板（无遮罩，底部上滑） -->
    <view v-if="showLogin" class="login">
      <view class="login__body">
        <view class="login__handle" />
        <view class="login__close" @tap="closeLogin">
          <AppIcon name="close" :size="18" color="#94A3B8" :stroke="1.8" />
        </view>

        <text class="login__title">登录{{ brandName }}</text>
        <text class="login__desc">登录后可下单、查看配送进度、使用水票与押桶记录</text>

        <view class="login__btn login__btn--wechat" hover-class="login__btn--tap" @tap="doWechatLogin">
          <text>{{ logging ? '登录中…' : '微信一键登录' }}</text>
        </view>
        <view class="login__agree" @tap="agreed = !agreed">
          <view class="login__check" :class="{ 'login__check--on': agreed }">
            <AppIcon v-if="agreed" name="check" :size="12" color="#FFFFFF" :stroke="2.4" />
          </view>
          <text class="login__agree-txt">
            已阅读并同意<text class="login__link">《用户协议》</text>与<text class="login__link">《隐私政策》</text>
          </text>
        </view>
      </view>
    </view>

    <!-- 编辑资料：无遮罩，底部上滑 -->
    <view v-if="showEdit" class="edit">
      <view class="edit__hd">
        <text class="edit__t">编辑资料</text>
        <view class="edit__close" hover-class="edit__close--tap" @tap="showEdit = false">
          <AppIcon name="close" :size="16" color="#475569" :stroke="2.1" />
        </view>
      </view>

      <view class="edit__body">
        <view class="efld efld--avatar">
          <text class="efld__k">头像</text>
          <view class="efld__avatar" hover-class="efld__avatar--tap">
            <image
              v-if="editAvatar"
              class="efld__avatar-img"
              :src="editAvatar"
              mode="aspectFill"
            />
            <AppIcon v-else name="user" :size="18" color="#94A3B8" :stroke="1.7" />
          </view>
          <text class="efld__v efld__v--hint">点击更换</text>
          <!-- 微信头像选择组件，回调 detail.avatarUrl 为临时文件路径；整行可点 -->
          <button class="efld__mask" open-type="chooseAvatar" @chooseavatar="onChooseAvatar" />
        </view>

        <view class="efld">
          <text class="efld__k">昵称</text>
          <input
            v-model="editName"
            class="efld__in"
            maxlength="20"
            placeholder="请输入昵称"
            placeholder-class="efld__ph"
          />
        </view>

        <view class="efld">
          <text class="efld__k">手机号</text>
          <input
            v-model="editPhone"
            class="efld__in"
            type="number"
            maxlength="11"
            placeholder="请输入手机号"
            placeholder-class="efld__ph"
          />
        </view>

        <text class="edit__tip">手机号用于接收送水与签收通知，仅本品牌可见，不对外展示</text>

        <view class="edit__btn" hover-class="edit__btn--tap" @tap="saveEdit">
          <text>{{ saving ? '保存中…' : '保存' }}</text>
        </view>

        <text class="edit__logout" @tap="confirmLogout">退出登录</text>
      </view>
    </view>

    <TabBar active="mine" />
  </view>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import TabBar from '../../components/TabBar.vue'
import { getNavLayout } from '../../utils/layout'
import { brandHotline, brandName, loadBrand } from '../../services/brand'
import {
  bindProfile,
  getCurrentUser,
  getLatestOrder,
  getMyCoupons,
  getMyOrders,
  getMyTickets,
  getRechargeAccount,
  type BindProfilePayload,
} from '../../services/api'
import {
  clearAuth,
  ensureSession,
  exchangeToken,
  getWxCode,
  readUser,
  type AuthUser,
} from '../../services/auth'
import { toLocalTime } from '../../utils/format'

const { statusBarHeight, headerHeight } = getNavLayout()

/** 客服电话优先用品牌配置，接口没配就沿用本地默认 */
const hotline = ref('400-820-6611')

/** 登录态：真实项目应由 Taro.getStorageSync('token') 与 wx.login 静默登录决定 */
const isLogin = ref(false)
const showLogin = ref(false)
const showEdit = ref(false)
const editName = ref('')
const editPhone = ref('')
const editAvatar = ref('')
/** 头像是否被改过，没改就不往接口塞 avatarUrl */
const avatarChanged = ref(false)
const saving = ref(false)

/** 手机号脱敏，与服务端返回口径保持一致 */
function maskPhone(phone?: string) {
  if (!phone || phone.length < 7) return phone || ''
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

/** 把 user 写回本地缓存，冷启动时 useDidShow 读到的是最新资料 */
function persistUser() {
  Taro.setStorageSync('qq_user', { ...user })
}
const agreed = ref(true)
const logging = ref(false)

const user = reactive<AuthUser>({
  id: '',
  name: '',
  phone: '',
  member: '',
  lastDelivery: '',
  community: '',
})

/** 四个资产数字都来自后端，接口回来前先占位 */
const assets = reactive({
  balance: '—',
  tickets: '—',
  barrels: '—',
  coupons: '—',
})

/**
 * 服务端真实资料与资产。
 * 资料以 currentUser 为准（换设备也能拿到昵称 / 头像 / 手机号）；
 * 余额 / 押桶 / 券数 / 水票数各取对应接口，任一接口失败就保留占位符。
 */
async function syncRemote() {
  const [info, tickets, account, coupons, latest] = await Promise.all([
    getCurrentUser(),
    getMyTickets(),
    getRechargeAccount(),
    getMyCoupons('0'),
    getLatestOrder(),
  ])
  if (info) {
    if (info.nickName) user.name = info.nickName
    if (info.phone) {
      user.phoneRaw = info.phone
      user.phone = maskPhone(info.phone)
    }
    if (info.avatarUrl) user.avatarUrl = info.avatarUrl
  }
  // currentUser 不返回会员等级、最近送水、社区网点，后两项用最近一笔订单补
  if (latest) {
    user.lastDelivery = toLocalTime(latest.createTime)
    user.community = latest.pointName
  }
  persistUser()

  if (tickets) assets.tickets = String(tickets.availableTimes ?? 0)
  if (account) {
    assets.balance = Number(account.totalAccountAmountBalance).toFixed(2)
    assets.barrels = String(account.currentBucketNum)
  }
  if (coupons) assets.coupons = String(coupons.length)

  loadOrderCounts()
}

const ORDER_ENTRIES = [
  { key: 'unpaid', label: '待支付', icon: 'doc' },
  { key: 'delivering', label: '配送中', icon: 'truck' },
  { key: 'pickup', label: '待自取', icon: 'store' },
  { key: 'aftersale', label: '售后', icon: 'headset' },
] as const

/** 订单角标：后端没有计数接口，用 pageSize=1 的列表查询取 total */
const counts = reactive<Record<string, number>>({ unpaid: 0, delivering: 0, pickup: 0, aftersale: 0 })

async function loadOrderCounts() {
  const [unpaid, delivering, pickup, refund] = await Promise.all([
    getMyOrders({ state: '0', pageSize: 1 }),
    getMyOrders({ tab: 'delivering', pageSize: 1 }),
    getMyOrders({ tab: 'pickup', pageSize: 1 }),
    getMyOrders({ tab: 'refund', pageSize: 1 }),
  ])
  counts.unpaid = unpaid?.total || 0
  counts.delivering = delivering?.total || 0
  counts.pickup = pickup?.total || 0
  counts.aftersale = refund?.total || 0
}

const badgeOf = (key: string) => (counts[key] > 0 ? String(counts[key]) : '')

const MENU = [
  { key: 'ledger', label: '水票台账', icon: 'ticket', color: '#F59E0B', needLogin: true },
  { key: 'deposit', label: '押桶押金中心', icon: 'box', color: '#059669', needLogin: true },
  { key: 'coupon', label: '优惠券', icon: 'coupon', color: '#F43F5E', needLogin: true },
  { key: 'address', label: '收货地址', icon: 'pin', color: '#1677FF', needLogin: true },
  { key: 'service', label: '品牌客服', icon: 'headset', color: '#64748B', needLogin: false },
] as const

function openLogin() {
  showLogin.value = true
}

function closeLogin() {
  showLogin.value = false
}

onMounted(async () => {
  await loadBrand()
  if (brandHotline.value) hotline.value = brandHotline.value
})

/** 需要登录的动作统一走这里 */
function guard(action: () => void) {
  if (!isLogin.value) {
    openLogin()
    return
  }
  action()
}

/** 主面板点击：未登录去登录，已登录进账号管理 */
function onProfileTap() {
  if (!isLogin.value) {
    openLogin()
    return
  }
  openEdit()
}

/** 打开编辑资料弹层 */
function openEdit() {
  if (!isLogin.value) {
    openLogin()
    return
  }
  editName.value = user.name
  editPhone.value = user.phoneRaw || ''
  editAvatar.value = user.avatarUrl || ''
  avatarChanged.value = false
  showEdit.value = true
}

/** 微信头像选择：tempFilePath 只有本机有效，读成 base64 才能持久化 */
function readAsBase64(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const fs: any = (Taro as any).getFileSystemManager?.()
    if (!fs) {
      reject(new Error('文件系统不可用'))
      return
    }
    fs.readFile({
      filePath: path,
      encoding: 'base64',
      success: (r: any) => resolve(String(r.data || '')),
      fail: reject,
    })
  })
}

async function onChooseAvatar(e: any) {
  const temp: string = e?.detail?.avatarUrl || ''
  if (!temp) return
  editAvatar.value = temp
  avatarChanged.value = true

  try {
    // 头像只需要小尺寸展示，先压再转，避免 base64 撑爆本地缓存
    const res: any = await Taro.compressImage({ src: temp, quality: 55 })
    const b64 = await readAsBase64(res?.tempFilePath || temp)
    if (!b64) return
    // 临时文件可能没有扩展名，只认 jpg，其余按 png 处理
    const raw = (temp.split('.').pop() || '').toLowerCase()
    const ext = raw.startsWith('jp') ? 'jpeg' : 'png'
    editAvatar.value = `data:image/${ext};base64,${b64}`
  } catch (err) {
    // H5 预览 / 压缩失败时退化成临时路径，本次会话内仍能看到效果
    console.warn('[mine] 头像本地化失败，仅临时预览', err)
  }
}

async function saveEdit() {
  const name = editName.value.trim()
  if (!name) {
    Taro.showToast({ title: '昵称不能为空', icon: 'none' })
    return
  }
  const phone = editPhone.value.trim()
  const phoneChanged = !!phone && phone !== (user.phoneRaw || '')
  if (phoneChanged && !/^1[3-9]\d{9}$/.test(phone)) {
    Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return
  }
  if (saving.value) return

  /* 头像是本机临时文件时没有可提交的 URL，只本地生效 */
  const remoteAvatar = /^https?:\/\//.test(editAvatar.value) ? editAvatar.value : ''

  const payload: BindProfilePayload = {}
  if (name !== user.name) payload.nickName = name
  if (phoneChanged) payload.phone = phone
  if (avatarChanged.value && remoteAvatar) payload.avatarUrl = remoteAvatar

  const needRequest = Object.keys(payload).length > 0
  if (!needRequest && !avatarChanged.value) {
    showEdit.value = false
    return
  }

  saving.value = true
  try {
    if (needRequest) {
      // 传什么更新什么：三个字段共用一个接口，返回更新后的完整用户信息
      const updated = await bindProfile(payload)
      if (updated) {
        user.name = updated.nickName || name
        if (updated.phone) {
          user.phoneRaw = updated.phone
          user.phone = maskPhone(updated.phone)
        }
        if (updated.avatarUrl) user.avatarUrl = updated.avatarUrl
      }
    }
    // 服务端没给回头像 URL 时，本地选的头像也要立刻可见
    if (avatarChanged.value && editAvatar.value) user.avatarUrl = editAvatar.value
    persistUser()
    showEdit.value = false
    Taro.showToast({
      title: avatarChanged.value && !remoteAvatar ? '头像已更新' : '已保存',
      icon: 'success',
    })
  } catch (e) {
    // request 层已 toast 服务端 message，这里不再重复
  } finally {
    saving.value = false
  }
}

function confirmLogout() {
  Taro.showModal({
    title: '退出登录',
    content: '退出后需要重新登录才能查看订单、水票与押桶记录。',
    confirmText: '退出登录',
    confirmColor: '#D92D20',
    cancelText: '再想想',
  })
    .then((res) => {
      if (!res.confirm) return
      clearAuth()
      // 清掉内存里的资料与编辑态，否则退出后弹层还残留上一个账号的昵称 / 手机号
      Object.assign(user, {
        id: '',
        name: '',
        phone: '',
        phoneRaw: '',
        avatarUrl: '',
        member: '',
        lastDelivery: '',
        community: '',
      })
      editName.value = ''
      editPhone.value = ''
      editAvatar.value = ''
      avatarChanged.value = false
      showEdit.value = false
      isLogin.value = false
      Taro.showToast({ title: '已退出登录', icon: 'none' })
    })
    .catch(() => {})
}

const ASSET_PAGE: Record<string, string> = {
  balance: '/pages/wallet/index',
  ticket: '/pages/tickets/index',
  barrel: '/pages/deposit/index',
  coupon: '/pages/coupons/index',
}

const MENU_PAGE: Record<string, string> = {
  ledger: '/pages/tickets/index',
  deposit: '/pages/deposit/index',
  coupon: '/pages/coupons/index',
  address: '/pages/address/index',
}

function onAsset(key: string) {
  const url = ASSET_PAGE[key]
  guard(() => {
    if (url) Taro.navigateTo({ url })
  })
}

function onOrders(key: string) {
  guard(() => Taro.navigateTo({ url: `/pages/orders/index?st=${key}` }))
}

function onMenu(key: string) {
  if (key === 'service') {
    Taro.makePhoneCall({ phoneNumber: hotline.value.replace(/-/g, '') || '4008206611' }).catch(() => {})
    return
  }
  const url = MENU_PAGE[key]
  if (!url) return
  const item = MENU.find((m) => m.key === key)
  if (item?.needLogin) {
    guard(() => Taro.navigateTo({ url }))
    return
  }
  Taro.navigateTo({ url })
}

/**
 * 每次回到本页都确认登录态：有 token 直接用，没有就静默登录（见 services/auth.ts）。
 * 用户主动退出过就停在未登录态，等他在登录面板里重新登录。
 */
useDidShow(async () => {
  const ok = await ensureSession()
  if (!ok) {
    isLogin.value = false
    return
  }
  const cached = readUser()
  if (cached) Object.assign(user, cached)
  isLogin.value = true
  // 本地缓存先兜住首屏，再用服务端资料覆盖
  syncRemote()
})

async function finishLogin() {
  logging.value = true
  Taro.showLoading({ title: '登录中', mask: true })
  try {
    // ① 拿一次性 code ② 交后端换 token
    const code = await getWxCode()
    const res = await exchangeToken({ code })
    Object.assign(user, res.user)
    isLogin.value = true
    showLogin.value = false
    Taro.showToast({ title: '登录成功', icon: 'success' })
    syncRemote()
  } catch (e: any) {
    Taro.showToast({ title: e?.message || '登录失败，请重试', icon: 'none' })
  } finally {
    Taro.hideLoading()
    logging.value = false
  }
}

async function doWechatLogin() {
  if (logging.value) return
  if (!agreed.value) {
    Taro.showToast({ title: '请先阅读并同意协议', icon: 'none' })
    return
  }
  await finishLogin()
}
</script>

<style lang="scss">
@use '../../styles/var.scss' as *;

.mine {
  min-height: 100vh;
  background: var(--bg);
  padding-bottom: calc(160rpx + env(safe-area-inset-bottom));
}

.nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  background: linear-gradient(90deg, #3d8bff, #1677ff);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: r(95);
  padding-right: r(95);

  &__title {
    font-size: r(17);
    font-weight: 600;
    color: #ffffff;
  }
}

.profile-card {
  margin: r(12);
  padding: r(16);
  border-radius: r(16);
  background: linear-gradient(150deg, #5aaeff, #1668f0);
  box-shadow: 0 r(6) r(16) r(-4) rgba(22, 119, 255, 0.35);
  color: #ffffff;
}

.profile {
  display: flex;
  align-items: center;
  gap: r(12);

  &--tap {
    opacity: 0.85;
  }

  &__avatar {
    width: r(48);
    height: r(48);
    border-radius: r(24);
    background: rgba(255, 255, 255, 0.25);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;

    &--guest {
      background: rgba(255, 255, 255, 0.16);
      border: 1px solid rgba(255, 255, 255, 0.28);
    }
  }

  &__avatar-img {
    width: 100%;
    height: 100%;
    border-radius: r(24);
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__row {
    display: flex;
    align-items: baseline;
    gap: r(8);
  }

  &__name {
    max-width: 55%;
    font-size: r(17);
    line-height: r(24);
    font-weight: 600;
    color: #ffffff;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__phone {
    font-size: r(11);
    color: rgba(255, 255, 255, 0.9);

    /* 未绑定时做个可点的下划线提示，跟已绑定的只读号码区分开 */
    &--bind {
      text-decoration: underline;
      text-underline-offset: r(2);
    }
  }

  &__action {
    flex-shrink: 0;
    height: r(26);
    padding: 0 r(12);
    border-radius: r(13);
    background: rgba(255, 255, 255, 0.22);
    border: 1rpx solid rgba(255, 255, 255, 0.34);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(11);
    color: #ffffff;

    &--tap {
      background: rgba(255, 255, 255, 0.34);
    }
  }

  &__member {
    display: block;
    margin-top: r(2);
    font-size: r(11);
    color: rgba(255, 255, 255, 0.8);
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.meta {
  margin-top: r(12);

  &__row {
    display: flex;
    align-items: center;
    gap: r(6);
    padding: r(2) 0;
  }

  &__k {
    flex-shrink: 0;
    font-size: r(11);
    color: rgba(255, 255, 255, 0.75);
  }

  &__v {
    flex: 1;
    min-width: 0;
    font-size: r(11);
    font-weight: 500;
    color: #ffffff;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.assets {
  display: flex;
  margin-top: r(12);

  &__item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: r(2);
  }

  &__num {
    font-size: r(18);
    line-height: r(25);
    font-weight: 600;
    color: #ffffff;
    font-variant-numeric: tabular-nums;

    &--guest {
      color: rgba(255, 255, 255, 0.65);
    }
  }

  &__label {
    font-size: r(11);
    color: rgba(255, 255, 255, 0.9);
  }
}

.card {
  margin: r(12);
  padding: r(16);
  background: #ffffff;
  border-radius: r(16);
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);

  &--list {
    padding-top: 0;
    padding-bottom: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: r(14);
    font-weight: 600;
    color: var(--n900);
  }

  &__more {
    font-size: r(12);
    color: var(--n500);
  }
}

.orders {
  display: flex;
  margin-top: r(14);

  &__item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: r(4);
    font-size: r(12);
    color: var(--n700);

    &--tap {
      opacity: 0.65;
    }
  }

  &__ic {
    position: relative;
  }

  &__txt--guest {
    color: var(--n400);
  }

  &__badge {
    position: absolute;
    top: r(-4);
    right: r(-10);
    min-width: r(16);
    height: r(16);
    padding: 0 r(4);
    border-radius: r(8);
    background: #f43f5e;
    color: #ffffff;
    font-size: r(9);
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

.row {
  display: flex;
  align-items: center;
  gap: r(12);
  padding: r(14) 0;
  border-bottom: 1rpx solid var(--line);

  &:last-child {
    border-bottom: none;
  }

  &--tap {
    opacity: 0.7;
  }

  &__label {
    flex: 1;
    min-width: 0;
    font-size: r(14);
    color: var(--n700);
  }
}

/* ---------- 退出登录按钮 ---------- */
.logout {
  margin: r(12);
  height: r(48);
  border-radius: r(16);
  background: #ffffff;
  box-shadow: 0 r(1) r(2) rgba(15, 23, 42, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: r(15);
  font-weight: 500;
  /* 与退出确认弹层的 confirmColor 保持一致 */
  color: #d92d20;

  &--tap {
    opacity: 0.7;
  }
}

/* ---------- 登录面板 ---------- */
.login {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-8) r(32) rgba(15, 23, 42, 0.14);
  /* 安全区由外层承担，内层不再参与 calc，避免 rpx 与 env 混算出错 */
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__body {
    position: relative;
    padding: r(10) r(20) r(24);
  }

  &__handle {
    width: r(36);
    height: r(4);
    margin: 0 auto r(16);
    border-radius: r(2);
    background: #e2e8f0;
  }

  &__close {
    position: absolute;
    top: r(14);
    right: r(16);
    width: r(28);
    height: r(28);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__title {
    display: block;
    font-size: r(20);
    line-height: r(28);
    font-weight: 600;
    color: var(--n900);
  }

  &__desc {
    display: block;
    margin-top: r(6);
    font-size: r(12);
    line-height: r(18);
    color: var(--n500);
  }

  &__btn {
    height: r(46);
    margin-top: r(16);
    border-radius: r(23);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: r(16);
    font-weight: 500;

    &--wechat {
      background: #07c160;
      color: #ffffff;
      margin-top: r(22);
    }

    &--plain {
      margin-top: r(16);
      background: #ffffff;
      color: var(--n700);
      border: 1rpx solid var(--line);
    }

    &--tap {
      opacity: 0.85;
    }

    /* 原生 button 需要抹掉默认边框、字号与内边距 */
    &--native {
      /* 只清水平外边距：这里写 margin: 0 会把上面 --plain 的上间距一并覆盖，
         两个按钮就贴在一起（之前就是这样） */
      margin-left: 0;
      margin-right: 0;
      padding: 0;
      width: 100%;
      line-height: normal;
      font-size: r(16);
      font-weight: 500;

      &::after {
        display: none;
      }
    }
  }

  &__agree {
    display: flex;
    align-items: flex-start;
    gap: r(8);
    margin-top: r(16);
  }

  &__check {
    width: r(16);
    height: r(16);
    margin-top: r(1);
    border-radius: r(8);
    border: 1rpx solid #cbd5e1;
    background: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &--on {
      background: var(--p);
      border-color: var(--p);
    }
  }

  &__agree-txt {
    flex: 1;
    font-size: r(11);
    line-height: r(16);
    color: var(--n500);
  }

  &__link {
    color: var(--p);
  }
}

/* ---------- 编辑资料弹层 ---------- */
.edit {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: #ffffff;
  border-radius: r(20) r(20) 0 0;
  box-shadow: 0 r(-8) r(32) rgba(15, 23, 42, 0.16);
  padding-bottom: constant(safe-area-inset-bottom);
  padding-bottom: env(safe-area-inset-bottom);

  &__hd {
    position: relative;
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

  &__body {
    padding: r(6) r(16) r(18);
  }

  &__tip {
    display: block;
    margin-top: r(10);
    font-size: r(11);
    line-height: 1.6;
    color: var(--n400);
  }

  &__btn {
    height: r(46);
    margin-top: r(16);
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

  &__logout {
    display: block;
    margin-top: r(14);
    text-align: center;
    font-size: r(12);
    color: var(--n500);
  }
}

.efld {
  display: flex;
  align-items: center;
  gap: r(10);
  min-height: r(52);
  border-bottom: 1rpx solid var(--line);

  &:last-of-type {
    border-bottom: 0;
  }

  &__k {
    width: r(62);
    flex: none;
    font-size: r(14);
    color: var(--n700);
  }

  &__in {
    flex: 1;
    min-width: 0;
    height: r(26);
    font-size: r(14);
    color: var(--n900);
  }

  &__ph {
    color: #b6c0ce;
  }

  &__v {
    flex: 1;
    min-width: 0;
    font-size: r(14);
    color: var(--n900);

    &--off {
      color: #b6c0ce;
    }

    &--hint {
      flex: none;
      font-size: r(12);
      color: var(--n400);
    }
  }

  /* 头像字段：圆形预览 + 覆盖整行的原生 chooseAvatar 按钮 */
  &--avatar {
    position: relative;
    padding: r(10) 0;
  }

  &__avatar {
    position: relative;
    width: r(40);
    height: r(40);
    border-radius: r(20);
    background: #f1f5f9;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: none;

    &--tap {
      opacity: 0.8;
    }
  }

  &__avatar-img {
    width: 100%;
    height: 100%;
  }

  &__mask {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    min-width: 0;
    height: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    opacity: 0;

    &::after {
      display: none;
    }
  }

  /* 原生 button 必须清掉默认边框与内边距（H5 默认宽 184px，会把整行挤爆） */
  &__btn {
    flex: 0 0 auto;
    width: auto;
    min-width: 0;
    margin: 0;
    padding: 0 r(12);
    height: r(28);
    line-height: r(28);
    border-radius: r(14);
    background: var(--p-soft);
    color: var(--p);
    font-size: r(12);
    font-weight: 500;
    white-space: nowrap;

    &::after {
      display: none;
    }
  }
}
</style>
