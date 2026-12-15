/**
 * 认证凭证本地存储（纯 localStorage 工具，不依赖 zustand，供 axios 拦截器与 store 共用）
 * key 与参考前端保持一致：access_token / refresh_token
 */
import type { AuthUser, TokenPair } from '@/types'

const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'dramapass:user'
/** 记住上次登录的用户名：退出和刷新失败都不清除，用于回填与入口判断 */
const LAST_USERNAME_KEY = 'dramapass:last_username'

export const tokenStore = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getLastUsername: () => localStorage.getItem(LAST_USERNAME_KEY),
  hasHistory: () => !!localStorage.getItem(LAST_USERNAME_KEY),

  setTokens(tokens: Pick<TokenPair, 'accessToken' | 'refreshToken'>) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  },

  /** 登录/注册成功：写入 Token、用户快照与上次用户名 */
  setAuth(tokens: Pick<TokenPair, 'accessToken' | 'refreshToken'>, user?: AuthUser) {
    this.setTokens(tokens)
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      localStorage.setItem(LAST_USERNAME_KEY, user.username)
    } else {
      localStorage.removeItem(USER_KEY)
    }
  },

  setLastUsername(username: string) {
    localStorage.setItem(LAST_USERNAME_KEY, username)
  },

  getCachedUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as AuthUser
    } catch {
      localStorage.removeItem(USER_KEY)
      return null
    }
  },

  /** 退出或刷新失败：清空登录态，但保留上次用户名（记住用户） */
  clear() {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}

/** 认证入口：有历史账号进登录页，否则进注册页 */
export const authEntryPath = () => (tokenStore.hasHistory() ? '/login' : '/register')
