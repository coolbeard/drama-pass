/**
 * 会员订阅接口：对齐后端 /api/membership/*（契约见 openapi.public.json）
 * 创建订单只传 planId，价格与币种由服务端按套餐快照决定。
 */
import { httpClient } from '@/api/client'
import type { CreateOrderResult, MembershipOrder, MembershipPlan } from '@/types'

export const membershipApi = {
  /** 启用中的套餐（无需登录） */
  getPlans: (): Promise<{ items: MembershipPlan[] }> =>
    httpClient.get('/membership/plans'),

  /** 创建支付订单（需登录），body 只传 planId */
  createOrder: (planId: string): Promise<CreateOrderResult> =>
    httpClient.post('/membership/orders', { planId }),

  /** 查询自己的订单（支付结果以后端回调为准，前端只轮询状态） */
  getOrder: (id: string): Promise<{ order: MembershipOrder }> =>
    httpClient.get(`/membership/orders/${encodeURIComponent(id)}`),
}
