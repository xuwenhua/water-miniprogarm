import Taro from '@tarojs/taro'

export interface NavLayout {
  /** 状态栏高度（px） */
  statusBarHeight: number
  /** 导航栏内容区高度（px） */
  navBarHeight: number
  /** 状态栏 + 导航栏总高度（px），自定义导航栏用它做 padding-top */
  headerHeight: number
}

const isPosNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0

/**
 * 计算自定义导航栏尺寸。
 * 注意：H5 与部分机型上 statusBarHeight 可能是 NaN 而非 undefined，
 * 用 `??` 兜底无效（NaN 不会被替换），必须显式做数值校验，
 * 否则会拼出 `padding-top: NaNpx` 被浏览器整条丢弃。
 */
export function getNavLayout(): NavLayout {
  let statusBarHeight = 20
  try {
    const raw = Taro.getSystemInfoSync().statusBarHeight
    if (isPosNumber(raw)) statusBarHeight = raw
  } catch (e) {
    statusBarHeight = 20
  }

  let navBarHeight = 44
  try {
    const menu = Taro.getMenuButtonBoundingClientRect()
    const top = Number(menu?.top)
    const height = Number(menu?.height)
    if (isPosNumber(top) && isPosNumber(height)) {
      const calc = (top - statusBarHeight) * 2 + height
      if (isPosNumber(calc) && calc >= 32 && calc <= 96) navBarHeight = calc
    }
  } catch (e) {
    navBarHeight = 44
  }

  return {
    statusBarHeight,
    navBarHeight,
    headerHeight: statusBarHeight + navBarHeight,
  }
}
