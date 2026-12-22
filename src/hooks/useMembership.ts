/**
 * 会员订阅 hooks：套餐列表、创建订单、当前用户（会员到期时间）。
 * 支付结果以后端渠道回调为准，前端不按支付页返回自行判定；支付后重新拉 /user/me。
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { authApi } from '@/api/auth'
import { membershipApi } from '@/api/membership'
import { ApiRequestError } from '@/api/client'
import { useAuthStore } from '@/store/auth'
import i18n from '@/i18n'
import type { MeUser } from '@/types'

export const membershipKeys = {
  plans: ['membership-plans'] as const,
  me: ['me'] as const,
}

/** 启用中的套餐（无需登录） */
export function useMembershipPlans() {
  return useQuery({
    queryKey: membershipKeys.plans,
    queryFn: () => membershipApi.getPlans(),
  })
}

/** 当前用户：登录态下才拉；会员判断只看返回的 membershipExpiresAt */
export function useMe() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: membershipKeys.me,
    queryFn: () => authApi.getMe(),
    enabled: isAuthenticated,
  })
}

/** 会员是否有效：membershipExpiresAt（毫秒）> 当前时间 */
export function useIsMember() {
  const { data } = useMe()
  const expiresAt = data?.user?.membershipExpiresAt
  return typeof expiresAt === 'number' && expiresAt > Date.now()
}

/** 下单错误码 → i18n key */
const ORDER_ERROR_KEY: Record<string, string> = {
  PLAN_NOT_FOUND: 'errors.PLAN_NOT_FOUND',
  PLAN_NOT_PAYABLE: 'errors.PLAN_NOT_PAYABLE',
  RATE_LIMITED: 'errors.RATE_LIMITED_FAST',
  // 后端实际返回 NOT_CONFIGURED（暂无可用支付方式）；PAYMENT_NOT_CONFIGURED 是早期契约里的名字。
  // 两个都留，避免后端改名后漏映射；未命中时 orderErrorText 会透传后端 message（可能是中文），
  // 所以这里必须命中 i18n 才能保证英文界面不漏中文。
  NOT_CONFIGURED: 'errors.PAYMENT_NOT_CONFIGURED',
  PAYMENT_NOT_CONFIGURED: 'errors.PAYMENT_NOT_CONFIGURED',
  PAYMENT_PROVIDER_ERROR: 'errors.PAYMENT_PROVIDER_ERROR',
  UNAUTHORIZED: 'errors.UNAUTHORIZED',
}

export function orderErrorText(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const key = ORDER_ERROR_KEY[err.code]
    return key ? i18n.t(key) : err.message
  }
  return i18n.t('errors.ORDER_FAIL')
}

/** 创建订单：下单不改变会员态，无需刷 me；returnUrl 由调用方按当前站点地址传入 */
export function useCreateOrder() {
  return useMutation({
    mutationFn: ({ planId, returnUrl }: { planId: string; returnUrl?: string }) =>
      membershipApi.createOrder(planId, returnUrl),
  })
}

/**
 * 轮询自己的订单状态，直到终态（paid/closed/refunded）停止。
 * 支付结果以后端回调为准，这里只用于回跳页展示。
 */
export function useOrder(id: string | null) {
  return useQuery({
    queryKey: ['membership-order', id],
    queryFn: () => membershipApi.getOrder(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.order.status
      return status === 'paid' || status === 'closed' || status === 'refunded' ? false : 1500
    },
  })
}

export type { MeUser }
