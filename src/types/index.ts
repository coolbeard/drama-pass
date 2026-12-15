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

/** 当前登录用户（POST /auth/login|register、GET /user/me） */
export interface AuthUser {
  id: string
  username: string
  role: UserRole
  /** ISO 8601 时间 */
  createdAt: string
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

/** 登录 / 注册请求体 */
export interface Credentials {
  username: string
  password: string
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
