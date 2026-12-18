/**
 * 认证 Hook：登录 / 注册 / 退出，统一写登录态。
 * 服务端 logout 失败也清理本地状态；401 自动刷新由 axios 拦截器处理。
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/store/auth'
import { membershipKeys } from '@/hooks/useMembership'
import type {
  AuthResult,
  ChangeEmailPayload,
  ChangePasswordPayload,
  Credentials,
} from '@/types'

/** 用户私有数据缓存：登录态变化时必须清空，避免串到下一个账号 */
const clearPrivateCache = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.removeQueries({ queryKey: ['favorites'] })
  queryClient.removeQueries({ queryKey: membershipKeys.me })
}

export function useAuth() {
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const setAuth = useAuthStore((s) => s.setAuth)
  const logoutStore = useAuthStore((s) => s.logout)
  const queryClient = useQueryClient()

  const loginMutation = useMutation({
    mutationFn: (payload: Credentials) => authApi.login(payload),
    onSuccess: (result: AuthResult) => {
      clearPrivateCache(queryClient)
      setAuth(result)
    },
  })

  const registerMutation = useMutation({
    mutationFn: (payload: Credentials) => authApi.register(payload),
    onSuccess: (result: AuthResult) => {
      clearPrivateCache(queryClient)
      setAuth(result)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clearPrivateCache(queryClient)
      logoutStore()
    },
  })

  const updateUserEmail = useAuthStore((s) => s.updateUserEmail)
  const changeEmailMutation = useMutation({
    mutationFn: (payload: ChangeEmailPayload) => authApi.updateEmail(payload),
    onSuccess: (result) => {
      updateUserEmail(result.email)
      queryClient.invalidateQueries({ queryKey: membershipKeys.me })
    },
  })

  // 改密码成功后后端撤销其它会话，当前会话仍有效，本地登录态不用动
  const changePasswordMutation = useMutation({
    mutationFn: (payload: ChangePasswordPayload) => authApi.updatePassword(payload),
  })

  const hydrate = useCallback(() => useAuthStore.getState().hydrate(), [])

  return {
    user,
    isAuthenticated,
    hydrate,
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    changeEmail: changeEmailMutation.mutateAsync,
    changePassword: changePasswordMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    isChangingEmail: changeEmailMutation.isPending,
    isChangingPassword: changePasswordMutation.isPending,
    loginError: loginMutation.error,
    registerError: registerMutation.error,
  }
}
