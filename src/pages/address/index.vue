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
      <!-- 加载中 -->
      <view v-if="loading && !list.length" class="state">
        <text class="state__t">加载中…</text>
      </view>

      <!-- 请求失败：给原因和重试，不拿 mock 顶替 -->
      <view v-else-if="error" class="state">
        <view class="state__ic">
          <AppIcon name="pin" :size="28" color="#94A3B8" :stroke="1.7" />
        </view>
        <text class="state__t">{{ error }}</text>
        <view class="state__btn" hover-class="state__btn--tap" @tap="load">
          <text>重试</text>
        </view>
      </view>

      <template v-else>
        <view
          v-for="a in list"
          :key="a.id"
          class="addr"
          :class="{ 'addr--pickable': isSelect }"
          :hover-class="isSelect ? 'addr--tap' : 'none'"
          @tap="onPick(a)"
        >
          <view class="addr__hd">
            <text class="addr__name">{{ a.contactName }}</text>
            <text class="addr__phone">{{ a.contactPhone }}</text>
            <text v-if="a.isDefault === '1'" class="tg tg--p addr__def">默认</text>
          </view>

          <text class="addr__txt">{{ fullAddress(a) }}</text>

          <view v-if="a.tag" class="addr__tags">
            <text class="tg" :class="a.tag === '家' ? 'tg--acc' : 'tg--p'">{{ a.tag }}</text>
          </view>

          <view class="addr__foot">
            <view
              v-if="a.isDefault !== '1'"
              class="addr__set"
              hover-class="addr__set--tap"
              :hover-stay-time="60"
              @tap.stop="setDefault(a)"
            >
              <text>设为默认</text>
            </view>

            <view class="addr__ops">
              <text class="addr__op" @tap.stop="onEdit(a)">编辑</text>
              <view class="addr__sep" />
              <text class="addr__op addr__op--danger" @tap.stop="onDelete(a)">删除</text>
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
      </template>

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

    <!-- 新增 / 编辑：底部上滑表单 -->
    <view v-if="showForm" class="sheet">
      <view class="sheet__mask" @tap="closeForm" />
      <view class="sheet__body">
        <view class="sheet__hd">
          <text class="sheet__t">{{ form.id ? '编辑地址' : '新增地址' }}</text>
          <view class="sheet__close" hover-class="sheet__close--tap" @tap="closeForm">
            <AppIcon name="close" :size="16" color="#475569" :stroke="2.1" />
          </view>
        </view>

        <scroll-view scroll-y class="sheet__scroll">
          <view class="fld">
            <text class="fld__k">收货人</text>
            <input
              v-model="form.contactName"
              class="fld__in"
              maxlength="32"
              placeholder="姓名"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">手机号</text>
            <input
              v-model="form.contactPhone"
              class="fld__in"
              type="number"
              maxlength="11"
              placeholder="11 位手机号"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">省市区</text>
            <picker class="fld__picker" mode="region" :value="form.region" @change="onRegionChange">
              <view class="fld__pick" :class="{ 'fld__pick--ph': !regionText }">
                {{ regionText || '请选择' }}
              </view>
            </picker>
          </view>

          <view class="fld">
            <text class="fld__k">小区/写字楼</text>
            <input
              v-model="form.communityName"
              class="fld__in"
              maxlength="64"
              placeholder="如：阳光花园"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">楼栋</text>
            <input
              v-model="form.building"
              class="fld__in"
              maxlength="32"
              placeholder="如：3 号楼"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">房号</text>
            <input
              v-model="form.roomNo"
              class="fld__in"
              maxlength="32"
              placeholder="如：2 单元 501"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">补充说明</text>
            <input
              v-model="form.detailAddress"
              class="fld__in"
              maxlength="255"
              placeholder="选填，如：进门左转上电梯"
              placeholder-class="fld__ph"
            />
          </view>

          <view class="fld">
            <text class="fld__k">标签</text>
            <view class="tags">
              <view
                v-for="t in TAGS"
                :key="t"
                class="tags__item"
                :class="{ 'tags__item--on': form.tag === t }"
                @tap="form.tag = form.tag === t ? '' : t"
              >
                <text>{{ t }}</text>
              </view>
            </view>
          </view>

          <view class="fld fld--last">
            <text class="fld__k">默认</text>
            <view class="switch" :class="{ 'switch--on': form.isDefault }" @tap="form.isDefault = !form.isDefault">
              <view class="switch__knob" />
            </view>
          </view>

          <text class="sheet__tip">楼层和电梯在确认订单时选择，上楼费按当次订单计算</text>
        </scroll-view>

        <view class="sheet__foot">
          <view class="sheet__btn" hover-class="sheet__btn--tap" @tap="submitForm">
            <text>{{ saving ? '保存中…' : '保存' }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'

import AppIcon from '../../components/AppIcon.vue'
import { getNavLayout } from '../../utils/layout'
import {
  deleteAddress,
  getAddressList,
  saveAddress,
  setDefaultAddress,
  type AddressSavePayload,
  type UserAddress,
} from '../../services/api'
import { requireSession } from '../../services/auth'

const { statusBarHeight, navBarHeight } = getNavLayout()

const TAGS = ['家', '公司', '学校']

/** 从确认订单页带 select=1 进来时，点卡片即选中并返回 */
const router = useRouter()
const isSelect = router.params?.select === '1'

const list = ref<UserAddress[]>([])
const loading = ref(false)
const error = ref('')

/* ---------- 列表 ---------- */

async function load() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const ok = await requireSession()
    if (!ok) {
      error.value = '请先登录后查看收货地址'
      return
    }
    // 后端已按「默认在前、其余按更新时间倒序」排好，前端不再排序
    list.value = await getAddressList()
  } catch (e) {
    // request 层已 toast 服务端 message，这里只负责把页面切到错误态
    error.value = '地址加载失败'
  } finally {
    loading.value = false
  }
}

useDidShow(() => {
  load()
})

/** 省市区 + 小区 + 楼栋 + 房号 + 补充说明；后端没有"楼层 / 电梯 / 配送范围"字段 */
function fullAddress(a: UserAddress) {
  return [
    [a.province, a.city, a.district].filter(Boolean).join(' '),
    a.communityName,
    a.building,
    a.roomNo,
    a.detailAddress ? `（${a.detailAddress}）` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function onPick(a: UserAddress) {
  if (!isSelect) return
  // 整条地址写进 storage，确认订单页用它显示并回传 addressId
  Taro.setStorageSync('qq_addr_pick', { ...a })
  Taro.navigateBack().catch(() => {})
}

function goBack() {
  Taro.navigateBack().catch(() => Taro.reLaunch({ url: '/pages/mine/index' }))
}

async function setDefault(a: UserAddress) {
  try {
    await setDefaultAddress(a.id)
    Taro.showToast({ title: '已设为默认地址', icon: 'none' })
    // 后端会清掉其它地址的默认位，顺序也会变，直接重拉最稳
    await load()
  } catch (e) {
    /* 失败信息由 request 层统一 toast */
  }
}

function onDelete(a: UserAddress) {
  Taro.showModal({
    title: '删除地址',
    content: `确定删除「${a.contactName} ${fullAddress(a)}」？删除后不可恢复。`,
    confirmText: '删除',
    confirmColor: '#D92D20',
    cancelText: '取消',
  })
    .then(async (res) => {
      if (!res.confirm) return
      try {
        await deleteAddress(a.id)
        Taro.showToast({ title: '已删除', icon: 'none' })
        await load()
      } catch (e) {
        /* 失败信息由 request 层统一 toast */
      }
    })
    .catch(() => {})
}

/* ---------- 新增 / 编辑表单 ---------- */

interface FormState {
  id: string
  contactName: string
  contactPhone: string
  /** picker 的 value：[省, 市, 区] */
  region: string[]
  communityName: string
  building: string
  roomNo: string
  detailAddress: string
  tag: string
  isDefault: boolean
}

function emptyForm(): FormState {
  return {
    id: '',
    contactName: '',
    contactPhone: '',
    region: [],
    communityName: '',
    building: '',
    roomNo: '',
    detailAddress: '',
    tag: '',
    isDefault: false,
  }
}

const showForm = ref(false)
const saving = ref(false)
const form = reactive<FormState>(emptyForm())

const regionText = computed(() => form.region.filter(Boolean).join(' '))

function onRegionChange(e: any) {
  const v = e?.detail?.value
  if (Array.isArray(v) && v.length) form.region = v.map(String)
}

function onAdd() {
  Object.assign(form, emptyForm())
  showForm.value = true
}

function onEdit(a: UserAddress) {
  Object.assign(form, {
    id: a.id,
    contactName: a.contactName || '',
    contactPhone: a.contactPhone || '',
    region: [a.province || '', a.city || '', a.district || ''],
    communityName: a.communityName || '',
    building: a.building || '',
    roomNo: a.roomNo || '',
    detailAddress: a.detailAddress || '',
    tag: a.tag || '',
    isDefault: a.isDefault === '1',
  })
  showForm.value = true
}

function closeForm() {
  if (saving.value) return
  showForm.value = false
}

async function submitForm() {
  if (saving.value) return

  const name = form.contactName.trim()
  const phone = form.contactPhone.trim()
  const community = form.communityName.trim()
  if (!name) {
    Taro.showToast({ title: '请填写收货人', icon: 'none' })
    return
  }
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    Taro.showToast({ title: '请填写正确的手机号', icon: 'none' })
    return
  }
  if (!community) {
    Taro.showToast({ title: '请填写小区 / 写字楼名称', icon: 'none' })
    return
  }

  // 空串一律不传：后端是「传什么更新什么」，编辑时传空串会把原值清掉
  const payload: AddressSavePayload = {
    contactName: name,
    contactPhone: phone,
    communityName: community,
  }
  if (form.id) payload.id = form.id
  if (form.region[0]) payload.province = form.region[0]
  if (form.region[1]) payload.city = form.region[1]
  if (form.region[2]) payload.district = form.region[2]
  if (form.building.trim()) payload.building = form.building.trim()
  if (form.roomNo.trim()) payload.roomNo = form.roomNo.trim()
  if (form.detailAddress.trim()) payload.detailAddress = form.detailAddress.trim()
  if (form.tag) payload.tag = form.tag
  // 编辑时保持原值：没动开关就不传，避免把默认位改掉
  if (form.isDefault) payload.isDefault = '1'

  saving.value = true
  try {
    await saveAddress(payload)
    showForm.value = false
    Taro.showToast({ title: '已保存', icon: 'success' })
    await load()
  } catch (e) {
    // 校验失败后端只回「系统繁忙，请稍后重试」（@Valid 没有字段级报错），保留表单让用户自己核对
  } finally {
    saving.value = false
  }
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

  &__btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: r(34);
    margin-top: r(14);
    padding: 0 r(22);
    border-radius: r(17);
    border: 1rpx solid #c7dbfb;
    font-size: r(13);
    font-weight: 500;
    color: var(--p);

    &--tap {
      background: var(--p-soft);
    }
  }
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

/* ---------- 新增 / 编辑表单 ---------- */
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
    max-height: 86vh;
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

  &__scroll {
    flex: 1;
    min-height: 0;
    padding: r(6) r(16) 0;
  }

  &__tip {
    display: block;
    padding: r(10) 0 r(4);
    font-size: r(11);
    line-height: 1.6;
    color: var(--n400);
  }

  &__foot {
    flex: none;
    padding: r(10) r(16) r(16);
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

    &--tap {
      background: #0a55be;
    }
  }
}

.fld {
  display: flex;
  align-items: center;
  gap: r(10);
  min-height: r(52);
  border-bottom: 1rpx solid var(--line);

  &--last {
    border-bottom: 0;
  }

  &__k {
    width: r(78);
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

  &__picker {
    flex: 1;
    min-width: 0;
  }

  &__pick {
    height: r(26);
    line-height: r(26);
    font-size: r(14);
    color: var(--n900);

    &--ph {
      color: #b6c0ce;
    }
  }
}

.tags {
  display: flex;
  align-items: center;
  gap: r(8);

  &__item {
    height: r(28);
    padding: 0 r(14);
    border-radius: r(14);
    background: var(--bg);
    font-size: r(12);
    color: var(--n500);
    display: flex;
    align-items: center;

    &--on {
      background: var(--p-soft);
      color: var(--p);
      font-weight: 500;
    }
  }
}

.switch {
  position: relative;
  width: r(44);
  height: r(24);
  border-radius: r(12);
  background: #cbd5e1;
  transition: background 0.2s;

  &--on {
    background: var(--p);
  }

  &__knob {
    position: absolute;
    top: r(2);
    left: r(2);
    width: r(20);
    height: r(20);
    border-radius: r(10);
    background: #ffffff;
    box-shadow: 0 1rpx 2rpx rgba(15, 23, 42, 0.2);
    transition: transform 0.2s;
  }

  &--on &__knob {
    transform: translateX(r(20));
  }
}
</style>
