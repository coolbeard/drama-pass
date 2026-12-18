/**
 * 会员订阅 hooks：套餐列表、创建订单、当前用户（会员到期时间）。
 * 支付结果以后端渠道回调为准，前端不按支付页返回自行判定；支付后重新拉 /user/me。
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { authApi } from '@/api/auth'
import { membershipApi } from '@/api/membership'
import { ApiRequestError } from '@/api/client'
import { useAuthStore } from '@/store/auth'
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

/** 下单错误码 → 用户可读文案 */
const ORDER_ERROR_TEXT: Record<string, string> = {
  PLAN_NOT_FOUND: '套餐不存在或已下架，请刷新后重试',
  PLAN_NOT_PAYABLE: '该套餐不支持在线支付，请选择其他套餐',
  RATE_LIMITED: '操作太频繁，请 1 分钟后再试',
  PAYMENT_NOT_CONFIGURED: '支付渠道暂未配置，请联系客服',
  PAYMENT_PROVIDER_ERROR: '支付渠道开单失败，请稍后重试',
  UNAUTHORIZED: '登录已失效，请重新登录',
}

export function orderErrorText(err: unknown): string {
  if (err instanceof ApiRequestError) {
    return ORDER_ERROR_TEXT[err.code] ?? err.message
  }
  return '下单失败，请稍后重试'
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
