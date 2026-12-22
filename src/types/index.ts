/**
 * 领域类型定义 —— 对齐后端 OpenAPI（Mini Reel API）
 * 响应统一包裹 { success, data }
 */

/** 统一响应包裹 */
export interface ApiResponse<T> {
  success: boolean
  data: T
}

export interface ApiError {
  code: string
  message: string
}

/** 用户角色 */
export type UserRole = 'user' | 'admin'

/** 当前登录用户（POST /auth/login|register、GET /user/me 的公共字段） */
export interface AuthUser {
  id: string
  username: string
  /** 注册可只用邮箱，后端按邮箱前缀生成 username；未绑定邮箱时为 null */
  email: string | null
  role: UserRole
  /** ISO 8601 时间 */
  createdAt: string
}

/** GET /api/user/me 的用户：比登录返回多了会员到期时间 */
export interface MeUser extends AuthUser {
  /** 毫秒时间戳，null 表示未开通；是否有效由前端结合 Date.now() 判断 */
  membershipExpiresAt: number | null
}

/** Token 对（expiresIn / refreshExpiresIn 单位：秒） */
export interface TokenPair {
  accessToken: string
  refreshToken: string
  tokenType: 'Bearer'
  expiresIn: number
  refreshExpiresIn: number
}

/** 登录 / 注册成功响应数据 */
export interface AuthResult extends TokenPair {
  user: AuthUser
}

/** 登录 / 注册请求体：本站只用邮箱注册登录（后端也支持用户名，此入口不暴露） */
export interface Credentials {
  email: string
  password: string
}

/** 修改邮箱请求体 PATCH /api/user/email：需验证当前密码 */
export interface ChangeEmailPayload {
  password: string
  email: string
}

/** 修改邮箱成功响应 data */
export interface ChangeEmailResult {
  email: string
}

/** 修改密码请求体 PATCH /api/user/password */
export interface ChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

/** 修改密码成功响应 data */
export interface ChangePasswordResult {
  passwordChanged: true
}

/** 刷新 Token 响应数据（仅 Token 对，不含 user） */
export type RefreshResult = TokenPair

/** 退出登录响应数据 */
export interface LogoutResult {
  loggedOut: true
}

/** 短剧列表项（GET /api/video） */
export interface VideoItem {
  id: number
  title: string
  cover: string
  episodeCount: number
  categoryId: number
  /** 评分，0 表示暂无 */
  score: number
  /** 0/1/2/3，含义由后端定义 */
  status: number
  platform: string | null
  sourceUpdatedAt: string
}

/** 分集（详情内 episodes[]） */
export interface Episode {
  episodeNumber: number
  title: string
  /** m3u8 播放地址 */
  url: string
  isFree: boolean
}

/** 短剧详情（GET /api/video/{id}） */
export interface VideoDetail extends VideoItem {
  description: string
  tags: string[]
  actors: string[]
  playCount: number
  totalEpisodes: number
  episodes: Episode[]
}

/** 分页列表返回 */
export interface VideoList {
  items: VideoItem[]
  hasMore: boolean
}

/** 列表查询参数 */
export interface VideoQuery {
  page?: number
  limit?: number
  categoryId?: number
  minScore?: number
  keyword?: string
  status?: number
  platform?: string
}

/** 系统配置中的分类（GET /api/config） */
export interface Category {
  id: number
  name: string
  sortOrder: number
  visible: boolean
}

/** 广告位条目（config.ads.*）：横屏 banner / 信息流等 */
export interface AdItem {
  id: number
  format: string
  kind: 'image' | 'video' | 'text'
  title: string | null
  mediaUrl: string | null
  linkUrl: string | null
  weight: number
}

/** 广告像素配置（config.adPixels[]）：出现哪个平台就加载哪个的基础代码 */
export interface AdPixel {
  platform: 'meta' | 'tiktok'
  pixelId: string
}

/** 首页楼层（GET /api/video/home）：manual=人工挑选，category=该分类最新 10 条 */
export interface HomeSection {
  title: string
  kind: 'manual' | 'category'
  items: VideoItem[]
}

/** 首页数据：横屏广告 banner（/config）+ 后端编排楼层（/video/home） */
export interface HomeFeed {
  banners: AdItem[]
  sections: HomeSection[]
}

/** 会员套餐（GET /api/membership/plans）：price 为币种最小单位，展示用 displayPrice */
export interface MembershipPlan {
  id: string
  name: string
  days: number
  /** 币种最小单位整数（USD 为分），不要直接展示 */
  price: number
  currency: string
  /** 展示价，如 "14.99" */
  displayPrice: string
}

/** 会员订单状态 */
export type OrderStatus = 'pending' | 'paid' | 'closed' | 'refunded'

/** 会员订单（创建/查询订单返回） */
export interface MembershipOrder {
  id: string
  status: OrderStatus
  planId: string
  planName: string
  planDays: number
  /** 币种最小单位整数 */
  amount: number
  currency: string
  expiresAt: string
  paidAt: string | null
  createdAt: string
}

/** 支付载荷：html=渠道支付页 HTML，redirect=跳转地址 */
export interface PayPayload {
  mode: 'html' | 'redirect'
  payload: string
}

/** 创建订单成功响应 data */
export interface CreateOrderResult {
  order: MembershipOrder
  pay: PayPayload
}

/**
 * 问题反馈（POST /api/feedback）
 * 后端 type 是自由字符串（非空、≤20 字），不做枚举校验，只作消息前缀；故分类由前端定义。
 */
export const FEEDBACK_TYPES = [
  '播放问题',
  '内容错误',
  '剧集缺失',
  '功能建议',
  '其他',
] as const

export type FeedbackType = (typeof FEEDBACK_TYPES)[number]

/** 提交反馈请求体：type/description 必填，其余可选 */
export interface CreateFeedbackPayload {
  type: FeedbackType
  description: string
  videoId?: number
  episode?: number
  systemInfo?: string
}

/** 提交反馈成功响应 data */
export interface FeedbackResult {
  id: number
  createdAt: string
}

/**
 * 本地观看进度（后端未提供历史接口，存 localStorage）
 */
export interface WatchProgress {
  videoId: number
  /** 剧集快照，避免追剧清单逐个请求详情 */
  title: string
  cover: string
  episodeNumber: number
  /** 播放位置（秒） */
  position: number
  duration: number
  updatedAt: string
}
