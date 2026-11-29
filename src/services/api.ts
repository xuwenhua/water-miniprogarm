import { request, requestOrNull } from './request'

/* ---------------- 类型 ---------------- */

export interface UserInfo {
  id: string
  openId?: string
  unionId?: string
  phone?: string
  nickName?: string
  avatarUrl?: string
  /** 0 未知 1 男 2 女 */
  sex?: string
  /** 0 正常 1 禁用 */
  state?: string
  defaultPointId?: string
  registerTime?: string
  lastLoginTime?: string
  token?: string
}

export interface LoginResult {
  token: string
  isNew: boolean
  userInfo: UserInfo
}

export interface HomeStatistics {
  /** 累计送水桶数（运营基数 + 已完成订单） */
  totalBucketCount: number
  /** 累计服务用户数 */
  totalUserCount: number
}

export interface AppConfig {
  id: string
  appId: string
  appName: string
  type?: string
  logoUrl?: string
  serviceHotline?: string
  shareTitle?: string
  shareImg?: string
  homePageConfig?: string
  deliveryNotice?: string
  /** 押桶功能开关 */
  depositSwitch?: string
  /** 水票功能开关 */
  ticketSwitch?: string
  totalBucketCount?: number
  totalUserCount?: number
  expirationDate?: string | null
}

export interface Banner {
  id: string
  title?: string
  imgUrl?: string
  linkType?: string
  linkValue?: string
  /** 1 首页轮播 2 首页弹窗 3 分类页 */
  positionType?: string
  sort?: number
  enabled?: boolean
  beginTime?: string
  endTime?: string
}

export interface Notice {
  id: string
  title?: string
  content?: string
  noticeType?: string
  state?: string
  publishTime?: string
}

export interface PointInfo {
  id: string
  pointName: string
  /** 1 社区 2 网点 */
  pointType: string
  pointTypeDesc?: string
  /** 1 小区 2 学校 3 园区 */
  subType?: string
  address?: string
  longitude?: number
  latitude?: number
  businessStartTime?: string
  businessEndTime?: string
  /** 距离（米），无定位时为 null */
  distance?: number | null
}

/* ---------------- 接口 ---------------- */

/** 微信登录：code 由 Taro.login() 取，必须交后端换 token */
export const login = (code: string) =>
  request<LoginResult>('/common/login', { method: 'POST', data: { code } })

/** 测试账号登录（仅联调环境，生产禁用） */
export const loginByTest = (phone: string) =>
  request<LoginResult>('/common/loginByTest', { method: 'POST', data: { phone } })

/** 首页统计：累计送水桶 / 服务用户 */
export const getHomeStatistics = () => requestOrNull<HomeStatistics>('/common/homePageStatistics')

/** 小程序配置：品牌名、客服电话、配送说明、功能开关 */
export const getAppConfig = () => requestOrNull<AppConfig>('/common/app-config')

/** 轮播 / 弹窗，positionType：1 轮播 2 弹窗 3 分类页 */
export const getBanners = (positionType?: string) =>
  requestOrNull<Banner[]>('/common/banners', { data: positionType ? { positionType } : {} })

/** 系统公告 */
export const getNotices = (limit = 10) => requestOrNull<Notice[]>('/common/notices', { data: { limit } })

/**
 * 默认推荐社区/网点（需登录）。
 * 未授权定位时不要传经纬度，后端按网点排序兜底。
 */
export const getNearestPoint = (params?: {
  longitude?: number | string
  latitude?: number | string
  pointType?: string
}) => requestOrNull<PointInfo>('/user/nearestPoint', { data: params || {} })

/** 附近最近 6 个社区/网点（需登录），用于切换弹层 */
export const getNearbyPoints = (params?: {
  longitude?: number | string
  latitude?: number | string
  pointType?: string
  subType?: string
}) => requestOrNull<PointInfo[]>('/user/nearbyPoints', { data: params || {} })

export interface BindProfilePayload {
  /** 手机号明文（大陆 11 位，租户内唯一） */
  phone?: string
  nickName?: string
  avatarUrl?: string
  /**
   * 微信 getPhoneNumber 回调里的 code。
   * 文档里的 bindProfile 只收手机号明文，前端也拿不到明文（微信只给 code）；
   * 这里额外带一个 phoneCode 字段，后端若在同接口里用 code 换号即可直接生效，
   * 未支持时后端会忽略它并原样返回当前用户信息，调用方据此回退到手动输入。
   */
  phoneCode?: string
}

/**
 * 绑定/更新资料：传什么更新什么（昵称、手机号、头像共用这一个接口）。
 * 返回更新后的完整用户信息，调用方用它刷新本地缓存。
 */
export const bindProfile = (data: BindProfilePayload) =>
  request<UserInfo>('/user/bindProfile', { method: 'POST', data })

/** 当前登录用户资料（身份取自 token，只能查自己） */
export const getCurrentUser = () => requestOrNull<UserInfo>('/user/currentUser')

/* ---------------- 水票 ---------------- */

export interface TicketCard {
  /** 批次ID，查明细时作为 countingId 回传 */
  id: string
  countingName: string
  countingDesc?: string
  totalTimes: number
  usedTimes: number
  remainingTimes: number
  price?: number
  buyTime?: string
  effectiveTimeEnd?: string
  remainDays?: number
  pointName?: string
  /** 1 使用中 2 购买中 3 商家清空 4 已用完 5 已退款 */
  state?: string
  stateDesc?: string
  available?: boolean
  canRenew?: boolean
}

export interface MyTickets {
  title?: string
  /** 可用总次数（仅可用批次） */
  availableTimes: number
  batchCount: number
  nearestExpireTime?: string | null
  tickets: TicketCard[]
}

export interface TicketFlow {
  /** 1 购买 2 使用核销 3 退票 */
  type: string
  typeDesc?: string
  title: string
  countingName?: string
  time: string
  /** 次数变动：购买为正，核销为负 */
  delta: number
  beforeTimes: number
  afterTimes: number
  orderNo?: string | null
}

export interface TicketDetail {
  countingId?: string | null
  countingName?: string | null
  purchaseTimes: number
  usedTimes: number
  refundTimes: number
  remainingTimes: number
  flows: TicketFlow[]
}

/** 我的水票：汇总 + 批次列表 */
export const getMyTickets = () => requestOrNull<MyTickets>('/user/myTickets')

/** 水票使用明细：不传 countingId = 全部批次合并 */
export const getTicketFlows = (countingId?: string) =>
  requestOrNull<TicketDetail>('/user/myTickets/detail', { data: countingId ? { countingId } : {} })

/* ---------------- 商品 ---------------- */

export interface GoodsCategory {
  id: string
  categoryName: string
  categoryType?: string
  iconUrl?: string
  sort?: number
}

export interface PointGoods {
  /** 规格ID，下单时回传（配合 quantity） */
  specId: string
  goodsId: string
  goodsName: string
  mainImg?: string
  brand?: string
  categoryId?: string
  /** 1 桶装水 2 箱装水 3 饮水机 4 配件 */
  goodsType?: string
  goodsTypeDesc?: string
  unit?: string
  /** 0 否 1 是 */
  depositRequired?: string
  specName?: string
  salePrice: number
  originalPrice?: number
  stock?: number
  /** 实际可下单库存 = stock - lockedStock */
  availableStock?: number
  sort?: number
}

export interface PointGoodsData {
  pointId: string
  pointName?: string
  merchantNo?: string
  categories: GoodsCategory[]
  goods: PointGoods[]
}

/** 选品页数据：售价与库存是网点级，必须带 pointId */
export const getPointGoods = (params: { pointId: string; categoryId?: string; keyword?: string }) =>
  requestOrNull<PointGoodsData>('/order/goods', { data: params })
