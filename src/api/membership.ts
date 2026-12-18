/**
 * 会员订阅接口：对齐后端 /api/membership/*（契约见 openapi.public.json）
 * 创建订单只传 planId，价格与币种由服务端按套餐快照决定。
 */
import { httpClient } from '@/api/client'
import type { CreateOrderResult, MembershipOrder, MembershipPlan } from '@/types'

/**
 * 支付回跳的订单号关联：下单时 orderId 尚未生成，但 returnUrl 必须先确定。
 * 因此下单前生成一个本地 ref 拼进 returnUrl，下单成功后把 ref → orderId 绑定。
 * 这样即使多个订单并存（如先下周卡未付、再下月卡），每个支付窗口跳回时
 * 都能凭自己 URL 里的 ref 精确找到对应订单，不会串到"最近一次"下单的订单。
 */
const LAST_ORDER_KEY = 'dramapass:last_order_id'
const ORDER_REFS_KEY = 'dramapass:order_refs'
const MAX_REFS = 20

export const lastOrderStore = {
  get: () => localStorage.getItem(LAST_ORDER_KEY),
  set: (id: string) => localStorage.setItem(LAST_ORDER_KEY, id),
}

export const orderRefStore = {
  /** 下单前生成，拼进 returnUrl 的 ?ref= 参数 */
  createRef: () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  /** 下单成功后绑定 ref → orderId，同时更新"最近一次"兜底值 */
  bind(ref: string, orderId: string) {
    let map: Record<string, string> = {}
    try {
      map = JSON.parse(localStorage.getItem(ORDER_REFS_KEY) ?? '{}')
    } catch {
      map = {}
    }
    map[ref] = orderId
    const refs = Object.keys(map)
    if (refs.length > MAX_REFS) {
      refs.slice(0, refs.length - MAX_REFS).forEach((k) => delete map[k])
    }
    localStorage.setItem(ORDER_REFS_KEY, JSON.stringify(map))
    localStorage.setItem(LAST_ORDER_KEY, orderId)
  },
  getByRef: (ref: string): string | null => {
    try {
      return JSON.parse(localStorage.getItem(ORDER_REFS_KEY) ?? '{}')[ref] ?? null
    } catch {
      return null
    }
  },
}

export const membershipApi = {
  /** 启用中的套餐（无需登录） */
  getPlans: (): Promise<{ items: MembershipPlan[] }> =>
    httpClient.get('/membership/plans'),

  /** 创建支付订单（需登录）。returnUrl 可选：支付完成后浏览器同步跳回的展示页 */
  createOrder: (planId: string, returnUrl?: string): Promise<CreateOrderResult> =>
    httpClient.post('/membership/orders', {
      planId,
      ...(returnUrl ? { returnUrl } : {}),
    }),

  /** 查询自己的订单（支付结果以后端回调为准，前端只轮询状态） */
  getOrder: (id: string): Promise<{ order: MembershipOrder }> =>
    httpClient.get(`/membership/orders/${encodeURIComponent(id)}`),
}
