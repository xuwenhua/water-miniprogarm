import Taro from '@tarojs/taro'

import { login as loginApi, type UserInfo } from './api'

const TOKEN_KEY = 'qq_token'
const USER_KEY = 'qq_user'
const CODE_KEY = 'qq_last_code'

export interface AuthUser {
  id: string
  name: string
  /** 展示用脱敏号码 138****6620 */
  phone: string
  /** 接口返回的真实号码，编辑资料时回填 */
  phoneRaw?: string
  /** 头像：http 链接或本机持久化的 base64 */
  avatarUrl?: string
  member: string
  lastDelivery: string
  community: string
}

export interface LoginPayload {
  /** Taro.login() 换来的临时登录凭证，5 分钟有效、只能用一次 */
  code: string
  /** getPhoneNumber 回调里的 code（基础库 2.21.2+），用于换手机号 */
  phoneCode?: string
}

export interface LoginResult {
  token: string
  user: AuthUser
}

/**
 * 获取微信登录凭证。
 * code 只能由后端用 appid + secret 调 jscode2session 换取 openid，
 * 前端不要尝试解析它。非微信环境（如 H5 预览）返回 mock，保证流程可跑通。
 */
export async function getWxCode(): Promise<string> {
  try {
    const res = await Taro.login()
    if (res && res.code) {
      // 拿到就打印，方便在开发者工具 Console 里核对链路
      console.log('[auth] 微信登录 code =', res.code)
      return res.code
    }
    console.warn('[auth] wx.login 未返回 code，原始结果 =', res)
  } catch (e) {
    // H5 / 非微信宿主环境会失败，走下面的兜底
    console.warn('[auth] wx.login 调用失败（非微信环境），改用 mock code', e)
  }
  const mock = `mock_${Date.now()}`
  console.log('[auth] mock code（非微信环境，仅供预览）=', mock)
  return mock
}

/** 手机号脱敏：138****6620 */
function maskPhone(phone?: string) {
  if (!phone || phone.length < 7) return phone || ''
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}

/**
 * 服务端 userInfo → 页面用的 AuthUser。
 * 会员等级 / 最近送水 / 社区这些页面字段接口暂不返回，先给中性默认值，
 * 等对应模块（会员、订单）接上再覆盖。
 */
function toAuthUser(u: UserInfo): AuthUser {
  return {
    id: u.id,
    name: u.nickName || '微信用户',
    phone: maskPhone(u.phone),
    phoneRaw: u.phone || '',
    avatarUrl: u.avatarUrl || '',
    member: '会员',
    lastDelivery: '',
    community: '',
  }
}

/**
 * 用 code 换业务 token。
 *
 * 真机：调 /common/login，由后端用 appid + secret 换 openid 并签发 token。
 * H5 / 非微信环境拿不到真实 code（getWxCode 返回 mock_ 前缀），走本地演示，
 * 否则预览环境永远登录不了。
 */
export async function exchangeToken(payload: LoginPayload): Promise<LoginResult> {
  if (!payload.code) throw new Error('缺少登录凭证')

  Taro.setStorageSync(CODE_KEY, payload.code)
  console.log(
    '[auth] 换取 token 的入参 =',
    JSON.stringify({ code: payload.code, phoneCode: payload.phoneCode || null }, null, 2),
  )

  if (!payload.code.startsWith('mock_')) {
    const res = await loginApi(payload.code)
    const user = toAuthUser(res.userInfo)
    Taro.setStorageSync(TOKEN_KEY, res.token)
    Taro.setStorageSync(USER_KEY, user)
    console.log('[auth] 登录成功，是否新用户 =', res.isNew)
    return { token: res.token, user }
  }

  // 本地预览用的假登录，不进真实链路
  const user: AuthUser = {
    id: 'u_' + payload.code.slice(0, 8),
    name: '王女士',
    phone: '138****6620',
    phoneRaw: '13800006620',
    avatarUrl: '',
    member: '黄金会员',
    lastDelivery: '2026-11-20 09:30',
    community: '阳光花园小区 · 阳光花园水站',
  }
  const token = `demo_${payload.code.slice(0, 12)}`
  Taro.setStorageSync(TOKEN_KEY, token)
  Taro.setStorageSync(USER_KEY, user)
  return { token, user }
}

export function readToken(): string {
  try {
    return Taro.getStorageSync(TOKEN_KEY) || ''
  } catch (e) {
    return ''
  }
}

export function readUser(): AuthUser | null {
  try {
    const u = Taro.getStorageSync(USER_KEY)
    return u && u.id ? (u as AuthUser) : null
  } catch (e) {
    return null
  }
}

export function readLastCode(): string {
  try {
    return Taro.getStorageSync(CODE_KEY) || ''
  } catch (e) {
    return ''
  }
}

export function clearAuth(): void {
  try {
    Taro.removeStorageSync(TOKEN_KEY)
    Taro.removeStorageSync(USER_KEY)
  } catch (e) {
    /* noop */
  }
}
