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
  /** 文档写 0否/1是，联调环境实际下发字符串 "1"，两种都要认 */
  enabled?: boolean | string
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

/** 微信登录：code 由 Taro.login() 取，必须交后端换 token。silent 用于启动时的静默登录 */
export const login = (code: string, silent = false) =>
  request<LoginResult>('/common/login', { method: 'POST', data: { code }, silent })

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
  /** 昵称，最长 20 字符 */
  nickName?: string
  /** 头像 URL，最长 500 字符（只能传链接，不能传 base64） */
  avatarUrl?: string
  /**
   * 微信 getPhoneNumber 回调里的 code。
   * 后端接口文档的 BindProfileReq 只有 phone / nickName / avatarUrl，没有这个字段，
   * 传过去会被忽略并原样返回当前用户。保留它是为了后端支持 code 换号后能直接生效，
   * 调用方在返回结果里拿不到 phone 时回退到手动输入。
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

/* ---------------- 通用分页 ---------------- */

/** 后端统一分页结构（PageResult） */
export interface PageResult<T> {
  total: number
  pages: number
  current: number
  pageSize: number
  rows: T[]
  columns?: unknown
}

/* ---------------- 网点 ---------------- */

export interface CommunityPoint {
  id: string
  pointName: string
  /** 1 社区 2 网点 */
  pointType: string
  /** 1 小区 2 学校 3 园区（仅社区） */
  subType?: string | null
  merchantNo?: string
  contactName?: string
  contactPhone?: string
  province?: string
  city?: string
  district?: string
  address?: string
  longitude?: number
  latitude?: number
  coverUrl?: string
  businessStartTime?: string
  businessEndTime?: string
  deliveryNotice?: string
  /** 0 停用 1 启用 */
  state?: string
  sort?: number
  remark?: string
}

/** 启用中的网点列表（免登录），可按城市过滤 */
export const getPointList = (city?: string) =>
  requestOrNull<CommunityPoint[]>('/point/list', { data: city ? { city } : {} })

/* ---------------- 收货地址 ---------------- */

export interface UserAddress {
  id: string
  userId?: string
  contactName: string
  contactPhone: string
  province?: string
  city?: string
  district?: string
  /** 小区 / 写字楼名称 */
  communityName: string
  building?: string
  roomNo?: string
  detailAddress?: string
  longitude?: number
  latitude?: number
  /** 家 / 公司 / 学校 */
  tag?: string
  /** 0 否 1 是 */
  isDefault?: string
}

export interface AddressSavePayload {
  /** 为空 = 新增；不为空 = 编辑 */
  id?: string
  contactName: string
  contactPhone: string
  province?: string
  city?: string
  district?: string
  communityName: string
  building?: string
  roomNo?: string
  detailAddress?: string
  longitude?: number
  latitude?: number
  tag?: string
  isDefault?: string
}

/** 我的收货地址：默认地址排前，其余按更新时间倒序 */
export const getAddressList = () => request<UserAddress[]>('/address/list')

/** 新增 / 编辑地址。isDefault=1 时后端自动清除其它地址的默认位；首个地址自动设为默认 */
export const saveAddress = (data: AddressSavePayload) =>
  request<UserAddress>('/address/save', { method: 'POST', data })

/** 删除地址（只能删自己的） */
export const deleteAddress = (id: string) =>
  request<string>('/address/delete', { method: 'POST', data: { id } })

/** 设为默认地址 */
export const setDefaultAddress = (id: string) =>
  request<string>('/address/setDefault', { method: 'POST', data: { id } })

/* ---------------- 优惠券 ---------------- */

export interface UserCoupon {
  /** 用户券ID，下单时回传 userCouponId */
  id: string
  userId?: string
  couponId: string
  couponName: string
  couponType?: string
  /** 抵扣金额（折扣券为空） */
  amount?: number | null
  discount?: number | null
  /** 使用门槛 */
  minAmount?: number | null
  /** 0 未使用 1 已使用 2 已过期 */
  state: string
  receiveTime?: string
  useTime?: string | null
  expireTime?: string
  orderId?: string | null
}

/** 我的优惠券：state 不传 = 全部 */
export const getMyCoupons = (state?: string) =>
  requestOrNull<UserCoupon[]>('/coupon/my', { data: state ? { state } : {} })

/** 下单可用券：未使用、未过期，传 amount 时校验门槛，可按商户 / 网点过滤；按到期时间升序 */
export const getAvailableCoupons = (params?: { amount?: number; merchantNo?: string; pointId?: string }) =>
  requestOrNull<UserCoupon[]>('/coupon/available', { data: params || {} })

/* ---------------- 押桶 ---------------- */

export interface DepositRecord {
  id: string
  recordNo: string
  /** 1 押桶 2 退桶 3 报损 */
  type: string
  typeDesc?: string
  bucketNum: number
  depositPrice: number
  totalAmount: number
  orderId?: string | null
  remark?: string
  createTime: string
}

/** 我的押桶流水（分页，按创建时间倒序） */
export const getDepositRecords = (params?: { pageNo?: number; pageSize?: number }) =>
  requestOrNull<PageResult<DepositRecord>>('/deposit/records', { data: params || {} })

/* ---------------- 储值充值 ---------------- */

export interface RechargeConfig {
  id: string
  merchantNo?: string
  pointId?: string
  rechargeAmount: number
  giftAmount: number
  giftBucketNum: number
  label?: string
  sort?: number
  /** 0 否 1 是 */
  enabled?: string
}

export interface RechargeRecord {
  id: string
  rechargeNo: string
  rechargeAmount: number
  giftAmount: number
  totalAmount: number
  giftBucketNum: number
  pointId?: string
  /** 0 余额 1 微信 5 现金 6 支付宝 */
  payMethod?: string
  /** 0 待支付 1 已支付 2 已退款 */
  payState: string
  payTime?: string | null
  /** 1 小程序 2 后台代充 */
  source?: string
  remark?: string
  createTime: string
}

/**
 * 我的账户：商户总账户 + 网点账户的余额 / 水票 / 押桶汇总。
 * 余额按网点账户记账，余额支付只能用 pointAccountAmountBalance。
 */
export interface RechargeAccount {
  merchantNo?: string | null
  totalAccountAmountBalance: number
  totalAccountRechargeBalance: number
  totalAccountGiftBalance: number
  totalAccountDepositBucketBalance: number
  totalAccountDepositAmountBalance: number
  totalAccountRemainingTicketTimes: number
  pointAccountAmountBalance: number
  pointAccountRechargeBalance: number
  pointAccountGiftBalance: number
  pointAccountDepositBucketBalance: number
  pointAccountDepositAmountBalance: number
  pointAccountRemainingTicketTimes: number
  /** 累计押桶数 */
  depositBucketNum: number
  /** 累计退桶数 */
  returnBucketNum: number
  /** 累计报损数 */
  damagedBucketNum: number
  /** 当前在押数 = 押桶 - 退桶 - 报损 */
  currentBucketNum: number
}

export interface RechargeWxOrder {
  rechargeId: string
  rechargeNo: string
  rechargeAmount: number
  /** 微信 JSAPI 调起支付参数，直接传给 Taro.requestPayment */
  payParams: Record<string, any>
}

/** 充值档位：金额一律以服务端档位为准，前端不传金额 */
export const getRechargeConfigs = (params?: { merchantNo?: string; pointId?: string }) =>
  requestOrNull<RechargeConfig[]>('/recharge/configs', { data: params || {} })

/** 发起充值微信支付：档位未绑定网点时必须传 pointId */
export const createRechargeWxOrder = (data: { configId: string; pointId?: string }) =>
  request<RechargeWxOrder>('/recharge/createWxOrder', { method: 'POST', data })

/** 我的充值记录（分页） */
export const getRechargeRecords = (params?: { pageNo?: number; pageSize?: number }) =>
  requestOrNull<PageResult<RechargeRecord>>('/recharge/records', { data: params || {} })

/** 我的账户汇总；merchantNo 不传 = 汇总全部商户 */
export const getRechargeAccount = (merchantNo?: string) =>
  requestOrNull<RechargeAccount>('/recharge/account', { data: merchantNo ? { merchantNo } : {} })

/* ---------------- 订单 ---------------- */

/** 0 待支付 1 待接单 2 备货中 3 配送中 4 已完成 5 已取消 6 退款中 7 已退款 */
export type OrderState = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7'

/** 列表 tab：all 全部 / pending 待接单 / delivering 配送中 / pickup 待自取 / finished 已完成 / unevaluated 待评价 / refund 售后退款 */
export type OrderTab = 'all' | 'pending' | 'delivering' | 'pickup' | 'finished' | 'unevaluated' | 'refund'

/** 支付方式：0 余额 1 微信 2 水票 */
export type PayMethod = '0' | '1' | '2'

export interface OrderItem {
  goodsId: string
  goodsName: string
  goodsImg?: string
  specName?: string
  unit?: string
  unitPrice: number
  quantity: number
}

/** 订单卡片（列表 / 余额支付 / 支付状态查询共用） */
export interface MyOrder {
  /** 订单ID，发起支付、取消、查详情都用它 */
  id: string
  orderNo: string
  state: OrderState
  stateDesc: string
  pointId: string
  pointName: string
  address?: string
  contactName?: string
  contactPhone?: string
  /** 1 立即送 2 预约送 */
  deliveryType?: string
  deliveryTypeDesc?: string
  /** 1 送货上门 2 到店自取 */
  deliveryMode?: string
  deliveryModeDesc?: string
  totalNum: number
  floorNo?: number
  /** 0 否 1 是 */
  hasElevator?: string
  goodsAmount: number
  deliveryFee: number
  upstairsFee: number
  depositAmount: number
  couponAmount: number
  discountAmount: number
  actualAmount: number
  /** 本次新增押桶数 */
  depositBucketNum?: number
  /** 本次回收空桶数 */
  returnBucketNum?: number
  deliverymanName?: string | null
  deliverymanPhone?: string | null
  createTime: string
  evaluated?: boolean
  items: OrderItem[]
}

export interface OrderOperation {
  /** CREATE / PAY / ACCEPT / DELIVER / FINISH / CANCEL / REFUND */
  operationType: string
  beforeState?: string
  afterState?: string
  /** 1 用户 2 商家 3 平台 4 系统 5 配送员 */
  operatorType?: string
  operatorName?: string
  remark?: string
  createTime: string
}

export interface OrderDetail extends MyOrder {
  appointmentTime?: string | null
  /** 水票核销次数 */
  ticketTimes?: number
  /** 送出桶数 */
  deliveryBucketNum?: number
  payMethod?: PayMethod | null
  payMethodDesc?: string | null
  /** 0 未支付 1 已支付 2 已退款 */
  payState?: string
  payTime?: string | null
  finishTime?: string | null
  userRemark?: string | null
  cancelReason?: string | null
  /** 操作记录（履约时间轴） */
  operations: OrderOperation[]
}

export interface CreateOrderPayload {
  pointId: string
  /** 必填，到店自取也要带 */
  addressId: string
  /** 1 立即送 2 预约送，默认 1 */
  deliveryType?: string
  /** 预约送达时间 yyyy-MM-dd HH:mm:ss，deliveryType=2 时必填 */
  appointmentTime?: string
  /** 1 送货上门 2 到店自取，默认 1 */
  deliveryMode?: string
  floorNo?: number
  /** 0 否 1 是 */
  hasElevator?: string
  /** 本单回收空桶数 */
  returnBucketNum?: number
  /** 用户优惠券ID（不是 couponId） */
  userCouponId?: string
  payMethod?: PayMethod
  userRemark?: string
  items: { specId: string; quantity: number }[]
}

/** 确认订单预览（试算）：不落库、不核销优惠券 */
export interface ConfirmOrder {
  pointId: string
  pointName: string
  deliveryMode: string
  deliveryModeDesc: string
  floorNo?: number
  hasElevator?: string
  totalNum: number
  goodsAmount: number
  deliveryFee: number
  upstairsFee: number
  depositAmount: number
  /** 单桶押金 */
  depositPrice: number
  /** 本单新增押桶数 */
  depositBucketNum: number
  returnBucketNum: number
  /** 当前在押桶数 */
  depositBucketBalance: number
  couponAmount: number
  couponName?: string | null
  /** 水票核销次数 */
  ticketTimes: number
  ticketDeductAmount: number
  /** 总优惠 = 优惠券 + 水票抵扣 */
  discountAmount: number
  /** 实付金额（水票全额抵扣时为 0） */
  actualAmount: number
  payMethod: PayMethod
  items: OrderItem[]
}

export interface CreateOrderResult {
  orderId: string
  orderNo: string
  totalNum: number
  goodsAmount: number
  deliveryFee: number
  upstairsFee: number
  depositAmount: number
  couponAmount: number
  discountAmount: number
  actualAmount: number
  payMethod: PayMethod
  /** 0 未支付 1 已支付（水票全额抵扣时下单即为 1） */
  payState: string
  /** 0 待支付 1 待接单 */
  state: OrderState
}

/** 我的订单（分页）。tab 不传时可用 state 精确查某个状态 */
export const getMyOrders = (params: { tab?: OrderTab; state?: OrderState; pageNum?: number; pageSize?: number }) =>
  requestOrNull<PageResult<MyOrder>>('/order/myOrders', { data: params })

/** 最近一笔订单（含已取消 / 已退款）；没有订单时返回 null */
export const getLatestOrder = () => requestOrNull<MyOrder | null>('/order/latestOrder')

/** 确认订单预览：按网点配送配置、楼层电梯、回收空桶、优惠券、水票试算金额。silent 用于输入过程中的自动重算 */
export const confirmOrder = (data: CreateOrderPayload, silent = false) =>
  request<ConfirmOrder>('/order/confirmOrder', { method: 'POST', data, silent })

/** 用户下单：创建待支付订单，返回订单ID与实付金额，之后再发起支付 */
export const createOrder = (data: CreateOrderPayload) =>
  request<CreateOrderResult>('/order/createOrder', { method: 'POST', data })

/** 余额支付：扣网点账户余额（先扣赠送再扣充值），订单流转为待接单 */
export const payOrderByBalance = (orderId: string) =>
  request<MyOrder>('/order/payByBalance', { method: 'POST', data: { orderId } })

/** 发起微信支付：返回 Taro.requestPayment 需要的参数 */
export const createOrderWxPay = (orderId: string) =>
  request<Record<string, any>>('/order/createWxOrder', { method: 'POST', data: { orderId } })

/** 支付成功后兜底查单（防止微信回调丢失） */
export const queryOrderPayStatus = (orderId: string) =>
  request<MyOrder>('/order/queryPayStatus', { method: 'POST', data: { orderId } })

/** 订单详情：主信息 + 商品 + 费用明细 + 操作记录；只能看自己的 */
export const getOrderDetail = (orderId: string) =>
  requestOrNull<OrderDetail>('/order/detail', { data: { orderId } })

/** 取消订单：仅「0 待支付」可取消；已支付订单需联系商家申请退款 */
export const cancelOrder = (orderId: string, reason?: string) =>
  request<string>('/order/cancel', { method: 'POST', data: { orderId, reason } })

/** 评价订单：订单须已完成且未评价过 */
export const evaluateOrder = (data: { orderId: string; score: number; content?: string; images?: string[] }) =>
  request<string>('/order/evaluate', { method: 'POST', data })
