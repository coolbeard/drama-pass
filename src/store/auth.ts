/**
 * 登录态 store：只保存当前用户与 token 状态，用户资料缓存同步在 localStorage。
 * 刷新页面时从 localStorage 恢复；退出或 token 失效时清空。
 */
import { create } from 'zustand'
import { tokenStore } from '@/api/token'
import type { AuthResult, AuthUser } from '@/types'

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  /** 登录 / 注册成功后写入 */
  setAuth: (result: AuthResult) => void
  /** 无感刷新拿到新 access token 后更新（user 不变） */
  setAccessToken: (token: string) => void
  logout: () => void
  /** 启动时从 localStorage 恢复 */
  hydrate: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: tokenStore.getCachedUser(),
  isAuthenticated: !!tokenStore.getAccessToken(),

  setAuth: (result) => {
    tokenStore.setAuth(result, result.user)
    set({ user: result.user, isAuthenticated: true })
  },

  setAccessToken: (token) => {
    localStorage.setItem('access_token', token)
    set({ isAuthenticated: true })
  },

  logout: () => {
    tokenStore.clear()
    set({ user: null, isAuthenticated: false })
  },

  hydrate: () => {
    const token = tokenStore.getAccessToken()
    set({
      user: token ? tokenStore.getCachedUser() : null,
      isAuthenticated: !!token,
    })
  },
}))
