/**
 * axios 实例：统一 baseURL、{success,data} 拆包、错误处理、JWT 无感刷新
 * 开发期 /api 由 vite 代理到后端；生产由网关转发
 */
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { config } from '@/config'
import { tokenStore } from '@/api/token'
import { trackingHeaders } from '@/api/tracking'
import { attributionHeaders } from '@/api/attribution'
import i18n from '@/i18n'
import type { ApiError, ApiResponse, RefreshResult } from '@/types'

export const httpClient = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15_000,
})

/** 后端业务错误 */
export class ApiRequestError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

/** 认证接口自身不带旧 token，401 时也不触发刷新，避免循环 */
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh']
const isAuthPath = (url?: string) => AUTH_PATHS.some((p) => url?.includes(p))

httpClient.interceptors.request.use((requestConfig) => {
  const token = tokenStore.getAccessToken()
  if (token && !isAuthPath(requestConfig.url)) {
    requestConfig.headers.Authorization = `Bearer ${token}`
  }
  // 统计头：后端据此记录访问/播放，前端不调上报接口。
  // /auth/refresh 走裸 axios（见 refreshTokens）不经过此拦截器，故不带统计头。
  Object.entries(trackingHeaders()).forEach(([key, value]) => requestConfig.headers.set(key, value))

  // 归因头：给后端下单/注册时落库，用于 CAPI 回传。
  // 只给写操作和登录态请求带——公共 GET（如 /api/config、列表）带自定义头会绕过边缘缓存，
  // 把本来能命中缓存的公共接口全部打回源站。有值才带，空值不传。
  const method = (requestConfig.method ?? 'get').toUpperCase()
  const isWrite = method !== 'GET' && method !== 'HEAD'
  if (isWrite || token) {
    Object.entries(attributionHeaders()).forEach(([key, value]) => requestConfig.headers.set(key, value))
  }
  return requestConfig
})

type RetryConfig = InternalAxiosRequestConfig & {
  /** 已用新 token 重试过，避免二次 401 无限循环 */
  _retried?: boolean
}

let isRefreshing = false
/** 刷新进行中时，其他 401 请求排队等待；拿到新 token 后各自重试 */
let waitQueue: Array<(token: string | null) => void> = []
const flushQueue = (token: string | null) => {
  waitQueue.forEach((cb) => cb(token))
  waitQueue = []
}

/** 用裸 axios 刷新，不经过本实例拦截器，避免递归 */
async function refreshTokens(): Promise<string> {
  const refreshToken = tokenStore.getRefreshToken()
  if (!refreshToken) throw new Error('NO_REFRESH_TOKEN')
  const { data } = await axios.post<ApiResponse<RefreshResult>>(
    `${config.apiBaseUrl}/auth/refresh`,
    { refreshToken },
    { timeout: 15_000 },
  )
  if (!data.success || !data.data?.accessToken) throw new Error('REFRESH_FAILED')
  tokenStore.setTokens(data.data)
  return data.data.accessToken
}

/** 401 时刷新 token 并重试原请求；并发请求共用一次刷新 */
async function handleUnauthorized(original: RetryConfig) {
  if (original._retried) {
    throw new ApiRequestError('UNAUTHORIZED', i18n.t('errors.UNAUTHORIZED'))
  }

  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      waitQueue.push((token) => {
        if (!token) {
          reject(new ApiRequestError('UNAUTHORIZED', i18n.t('errors.UNAUTHORIZED_EXPIRED')))
          return
        }
        original._retried = true
        original.headers.Authorization = `Bearer ${token}`
        resolve(httpClient(original))
      })
    })
  }

  isRefreshing = true
  original._retried = true
  try {
    const token = await refreshTokens()
    flushQueue(token)
    original.headers.Authorization = `Bearer ${token}`
    return await httpClient(original)
  } catch {
    flushQueue(null)
    tokenStore.clear()
    throw new ApiRequestError('UNAUTHORIZED', i18n.t('errors.UNAUTHORIZED_EXPIRED'))
  } finally {
    isRefreshing = false
  }
}

// 响应拦截器：拆出 data、统一业务错误；401 触发无感刷新
httpClient.interceptors.response.use(
  (response) => {
    const body = response.data as ApiResponse<unknown>
    // 事件上报等少数接口结构不同，这里按标准包裹处理
    if (body && typeof body === 'object' && 'success' in body) {
      if (!body.success) {
        const err = (body as unknown as { error?: ApiError }).error
        throw new ApiRequestError(err?.code ?? 'UNKNOWN', err?.message ?? i18n.t('errors.REQUEST_FAILED'))
      }
      return body.data
    }
    return response.data
  },
  async (error: AxiosError<{ error?: ApiError }>) => {
    const original = error.config as RetryConfig | undefined
    // 认证接口的 401 是业务错误（账号/密码错误、邮箱占用等），保留后端 code/message，
    // 不能当作登录过期去刷新 token，否则真实错误码会被 UNAUTHORIZED 覆盖
    if (error.response?.status === 401 && original && !isAuthPath(original.url)) {
      return handleUnauthorized(original)
    }
    const code = error.response?.data?.error?.code
    const message = error.response?.data?.error?.message ?? error.message
    return Promise.reject(new ApiRequestError(code ?? 'NETWORK_ERROR', message))
  },
)
