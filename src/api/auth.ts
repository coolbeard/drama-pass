/**
 * 认证接口：对齐后端 /api/auth/* 与 /api/user/me。
 * 登录/注册成功后由上层写 Token；Token 刷新由 axios 拦截器统一处理，不在此暴露给业务组件。
 */
import { httpClient } from '@/api/client'
import { tokenStore } from '@/api/token'
import type {
  AuthResult,
  ChangeEmailPayload,
  ChangeEmailResult,
  ChangePasswordPayload,
  ChangePasswordResult,
  Credentials,
  LogoutResult,
  MeUser,
} from '@/types'

export const authApi = {
  register: (payload: Credentials): Promise<AuthResult> =>
    httpClient.post('/auth/register', payload),

  login: (payload: Credentials): Promise<AuthResult> =>
    httpClient.post('/auth/login', payload),

  logout: (): Promise<LogoutResult> => httpClient.post('/auth/logout'),

  /** 当前用户：会员到期时间只在 /user/me 返回，登录/注册的用户快照里没有 */
  getMe: (): Promise<{ user: MeUser }> => httpClient.get('/user/me'),

  /** 修改邮箱：需带当前密码，成功后返回新邮箱 */
  updateEmail: (payload: ChangeEmailPayload): Promise<ChangeEmailResult> =>
    httpClient.patch('/user/email', payload),

  /** 修改密码：需带当前密码；成功后撤销其它设备的会话 */
  updatePassword: (payload: ChangePasswordPayload): Promise<ChangePasswordResult> =>
    httpClient.patch('/user/password', payload),
}

export { tokenStore }
