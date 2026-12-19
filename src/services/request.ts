import Taro from '@tarojs/taro'

/**
 * 服务端环境
 *
 * 注意：这是联调环境的 http 地址。
 * - 真机必须配 https（或在小程序后台把域名加入 request 合法域名，开发期可在开发者工具勾选「不校验合法域名」）
 * - H5 预览走 localhost，请求该域名会受 CORS 限制，因此调用方必须容忍失败并回退本地数据
 */
export const BASE_URL = 'http://njtest.natapp1.cc/zzxc-water-client-application'
export const API_PREFIX = '/water/client/api'

/** 微信小程序 AppID，公共接口靠它定位品牌租户 */
export const APP_ID = 'wx5693718434ee26c5'

const TOKEN_KEY = 'qq_token'

/** 统一响应结构 */
export interface ApiResp<T> {
  success: boolean
  message: string
  code: number
  data: T
  timestamp?: number
}

export class ApiError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

interface ReqOptions {
  method?: 'GET' | 'POST'
  data?: Record<string, any>
  /** 静默模式：不弹 toast，由调用方自己处理（首页这类非阻塞数据用它） */
  silent?: boolean
}

function buildQuery(data?: Record<string, any>) {
  if (!data) return ''
  const parts = Object.keys(data)
    .filter((k) => data[k] !== undefined && data[k] !== null && data[k] !== '')
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(data[k]))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

/**
 * 统一请求：拼前缀、塞公共头、解包 data、统一错误与 401 处理
 */
export async function request<T>(path: string, options: ReqOptions = {}): Promise<T> {
  const { method = 'GET', data, silent = false } = options

  const header: Record<string, string> = {
    'zzxc-appId': APP_ID,
    'Content-Type': 'application/json',
  }
  const token = Taro.getStorageSync(TOKEN_KEY)
  // 网关只认名为 token 的请求头（联调环境实测：Authorization 无论裸 token 还是 Bearer 都返回 401）
  if (token) header.token = token

  // 演示会话（H5 预览 / 非微信环境）没有真实 token，不打后端，按未登录处理且不弹提示
  if (typeof token === 'string' && token.startsWith('demo_')) {
    throw new ApiError(401, '演示会话未连接后端')
  }

  const url =
    BASE_URL + API_PREFIX + path + (method === 'GET' ? buildQuery(data) : '')

  let res: Taro.request.SuccessCallbackResult<ApiResp<T>>
  try {
    res = await Taro.request<ApiResp<T>>({
      url,
      method,
      data: method === 'POST' ? data : undefined,
      header,
      timeout: 12000,
    })
  } catch (e) {
    if (!silent) Taro.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
    throw new ApiError(-1, '网络异常')
  }

  const body = res.data
  if (!body || typeof body !== 'object') {
    if (!silent) Taro.showToast({ title: '服务返回异常', icon: 'none' })
    throw new ApiError(res.statusCode || -1, '返回体为空')
  }

  if (res.statusCode === 401 || body.code === 401) {
    // 登录态失效：清本地凭证，交给调用方决定是否跳登录
    Taro.removeStorageSync(TOKEN_KEY)
    Taro.removeStorageSync('qq_user')
    if (!silent) Taro.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
    throw new ApiError(401, body.message || '未登录')
  }

  if (body.code !== 200 || body.success === false) {
    if (!silent) Taro.showToast({ title: body.message || '请求失败', icon: 'none' })
    throw new ApiError(body.code, body.message || '请求失败')
  }

  return body.data
}

/** 静默版：失败不打扰用户，返回 null，用于首页这类「拿不到就用兜底数据」的场景 */
export async function requestOrNull<T>(path: string, options: ReqOptions = {}): Promise<T | null> {
  try {
    return await request<T>(path, { ...options, silent: true })
  } catch (e) {
    return null
  }
}
