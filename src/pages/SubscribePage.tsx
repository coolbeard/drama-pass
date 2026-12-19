/**
 * 会员订阅页：套餐来自 GET /api/membership/plans，价格展示用 displayPrice。
 * 下单只传 planId；成功后在新窗口打开 GET /api/pay/{orderId}（后端页面，输出渠道支付页，无需 Token）。
 * 支付结果以后端渠道回调为准，前端不按支付页返回判定；支付窗口切回本页时重新拉 /user/me 反映最新会员态。
 * 手机：竖排套餐 + 底部固定付款栏；PC：左对齐标题 + 三列套餐 + 内容流付款卡。
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { CrownIcon } from '@phosphor-icons/react'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'
import { orderRefStore } from '@/api/membership'
import {
  useCreateOrder,
  useMe,
  useMembershipPlans,
  orderErrorText,
} from '@/hooks/useMembership'
import type { MembershipPlan } from '@/types'

/** 展示价前缀：契约给的是数字串 + 币种代码，符号由前端补 */
const CURRENCY_SYMBOL: Record<string, string> = {
  USD: '$',
  CNY: '¥',
  EUR: '€',
  GBP: '£',
}
const priceOf = (plan: MembershipPlan) =>
  `${CURRENCY_SYMBOL[plan.currency] ?? plan.currency + ' '}${plan.displayPrice}`

/** 周期文案，完全由后端 days 派生 */
function periodOf(days: number) {
  if (days === 7) return '/周'
  if (days === 30) return '/月'
  if (days === 365) return '/年'
  if (days % 365 === 0) return `/${days / 365}年`
  if (days % 30 === 0) return `/${days / 30}月`
  if (days % 7 === 0) return `/${days / 7}周`
  return `/${days}天`
}

/** 付款按钮：手机放底部固定栏、PC 跟在套餐下方 */
function PayButton({
  label,
  onPay,
  disabled,
}: {
  label: string
  onPay: () => void
  disabled?: boolean
}) {
  return (
    <button
      onClick={onPay}
      disabled={disabled}
      className="w-full shrink-0 rounded-full bg-linear-to-r from-[#ff2d6f] to-[#ff6b9d] py-3.5 text-center text-base font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 lg:max-w-sm"
    >
      {label}
    </button>
  )
}

export function SubscribePanel() {
  useDocumentMeta('订阅会员')
  const [selected, setSelected] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = (msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { data: plansData, isLoading, isError, refetch: refetchPlans } = useMembershipPlans()
  const { data: me, refetch: refetchMe } = useMe()
  const createOrder = useCreateOrder()

  // 支付窗口关闭后用户切回本页时刷新会员态（支付结果以后端回调为准，这里只触发重拉）
  // 进入本页时 useMe() 挂载已自动拉一次，无需额外 refetch，避免重复请求
  useEffect(() => {
    if (!isAuthenticated) return
    const onFocus = () => void refetchMe()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [isAuthenticated, refetchMe])

  const plans = plansData?.items ?? []
  const plan: MembershipPlan | undefined = plans[selected] ?? plans[0]
  const expiresAt = me?.user?.membershipExpiresAt
  const isMember = typeof expiresAt === 'number' && expiresAt > Date.now()

  const payLabel = !isAuthenticated
    ? '登录后立即订阅'
    : createOrder.isPending
      ? '提交中...'
      : isMember && plan
        ? `${priceOf(plan)} 延长 ${plan.days} 天`
        : `${plan ? priceOf(plan) : ''} 立即订阅`

  const handlePay = async () => {
    if (!isAuthenticated) {
      navigate(authEntryPath(), { state: { from: '/dashboard/subscribe' } })
      return
    }
    if (!plan || createOrder.isPending) return

    // 必须在点击事件同步栈里开窗，await 之后再开会被浏览器当弹窗拦截
    // 指定尺寸让 PC 上呈收银台式小窗口；移动端浏览器会忽略尺寸，自动降级为新页面
    const w = 460
    const h = 720
    const left = Math.max(0, (window.screen.width - w) / 2)
    const top = Math.max(0, (window.screen.height - h) / 2)
    const win = window.open('', '_blank', `width=${w},height=${h},left=${left},top=${top}`)
    if (!win) {
      showToast('请允许浏览器弹出新窗口后重试')
      return
    }
    // 先写个过渡提示，避免下单期间新窗口一片空白；失败时直接关闭
    win.document.write(
      '<title>正在打开支付页...</title><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;color:#666">正在创建订单...</body>',
    )
    try {
      // returnUrl 指向前端结果页：渠道付完同步跳回该页展示结果。
      // orderId 下单时才生成，无法预填；先生成 ref 拼进 returnUrl，跳回时凭 ref 精确找回本单。
      // 多个订单并存时（先下 A 未付、再下 B），各自 URL 带各自 ref，不会串单。
      const ref = orderRefStore.createRef()
      const returnUrl = `${window.location.origin}/pay/result?ref=${encodeURIComponent(ref)}`
      const { order } = await createOrder.mutateAsync({ planId: plan.id, returnUrl })
      orderRefStore.bind(ref, order.id)
      // /api/pay/{orderId} 是后端页面（no-store、免 Token）：html 模式输出渠道页，redirect 模式自动 302
      // 用 assign 复用刚开的窗口，而不是再开一个
      const payUrl = `${window.location.origin}/api/pay/${encodeURIComponent(order.id)}`
      win.location.assign(payUrl)
      win.focus()
    } catch (err) {
      win.close()
      showToast(orderErrorText(err))
    }
  }

  const maxDays = plans.length ? Math.max(...plans.map((p) => p.days)) : 0

  return (
    <div className="relative text-ink max-lg:pb-36">
      <div className="relative w-full max-w-6xl">
        {/* 顶部标题区：与其他页面一致左对齐 */}
        <div className="lg:mb-8">
          <h2 className="mb-5 hidden text-3xl font-bold lg:block">会员订阅</h2>
          <p className="mt-4 text-xl font-bold tracking-wide text-white lg:mt-0 lg:text-2xl">
            订阅会员，全站短剧畅看
          </p>
          {isAuthenticated && (
            <p className="mt-2 text-sm text-muted">
              {isMember && expiresAt
                ? `当前为会员，有效期至 ${new Date(expiresAt).toLocaleDateString('zh-CN')}`
                : '当前尚未订阅会员'}
            </p>
          )}
        </div>

        {/* 套餐列表：手机竖排、PC 三列横排铺满 */}
        {isLoading ? (
          <p className="py-16 text-center text-muted">套餐加载中...</p>
        ) : isError || plans.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted">套餐暂时无法加载</p>
            <button
              onClick={() => void refetchPlans()}
              className="mt-3 rounded-full border border-line px-5 py-2 text-sm text-ink transition-colors hover:bg-white/5"
            >
              重试
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-3 lg:mt-0 lg:grid-cols-3 lg:gap-5">
            {plans.map((p, i) => {
              const active = (plan?.id ?? '') === p.id
              return (
                <button
                  key={p.id}
                  onClick={() => setSelected(i)}
                  aria-pressed={active}
                  className={`relative flex h-full min-h-34 flex-col overflow-hidden rounded-xl border-2 px-5 py-4 text-left transition-colors lg:min-h-56 lg:rounded-2xl lg:p-6 ${
                    active
                      ? 'border-[#ff4d7d] bg-linear-to-br from-[#3b1226] to-[#1a1018]'
                      : 'border-transparent bg-[#232326] hover:bg-[#2b2b2f]'
                  }`}
                >
                  {/* 大皇冠水印 */}
                  <CrownIcon
                    size={104}
                    weight="fill"
                    className="pointer-events-none absolute -right-1 top-1 text-[#ffffff]/6"
                    aria-hidden="true"
                  />
                  {/* 最长天数派生角标 */}
                  {p.days === maxDays && maxDays > 0 && (
                    <span className="absolute right-0 top-0 rounded-bl-lg bg-[#ff2d6f] px-2 py-0.5 text-xs font-bold text-white">
                      最划算
                    </span>
                  )}
                  <div className="relative flex flex-1 flex-col">
                    <div className="text-sm font-semibold text-white lg:text-base">{p.name}</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-white lg:text-3xl">
                        {priceOf(p)}
                      </span>
                      <span className="text-xs text-muted">{periodOf(p.days)}</span>
                    </div>
                    <div className="mt-auto pt-2 text-xs text-muted">
                      {p.days} 天有效期 · 到期后可再次开通
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* PC 付款区：当前套餐在上、按钮放最后 */}
        <div className="mt-6 hidden flex-col items-start gap-3 lg:flex">
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-white">
              当前套餐：{plan ? `${plan.name} · ${priceOf(plan)}` : '—'}
            </p>
            <p className="mt-1 text-xs text-muted">点击后在新窗口完成支付，请勿重复提交</p>
          </div>
          <PayButton
            label={payLabel}
            onPay={handlePay}
            disabled={!plan || createOrder.isPending}
          />
        </div>

        {/* 订阅说明 */}
        <p className="mt-6 text-xs leading-relaxed text-muted lg:text-sm">
          在新窗口完成支付后切回本页，会员状态会自动更新；若未生效请稍等或刷新。订单 30 分钟未支付将自动关闭。
        </p>
      </div>

      {/* 手机底部固定付款栏（PC 已改为内容流内） */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-[#141416]/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto max-w-130">
          <p className="mb-2 text-xs text-muted">
            当前套餐：{plan ? `${plan.name} · ${priceOf(plan)}` : '—'}
          </p>
          <PayButton
            label={payLabel}
            onPay={handlePay}
            disabled={!plan || createOrder.isPending}
          />
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none fixed bottom-40 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}
