/**
 * 会员订阅页：套餐来自 GET /api/membership/plans，价格展示用 displayPrice。
 * 下单只传 planId；成功后在新标签页打开 GET /api/pay/{orderId}（后端页面，输出渠道支付页，无需 Token）。
 * 支付结果以后端渠道回调为准，前端不按支付页返回判定；付完由 returnUrl 跳回结果页，切回本页时重拉 /user/me 反映会员态。
 * 手机：竖排套餐 + 底部固定付款栏；PC：左对齐标题 + 三列套餐 + 内容流付款卡。
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { CrownIcon } from '@phosphor-icons/react'
import { useAuthStore } from '@/store/auth'
import { useI18n, type Language } from '@/i18n/useI18n'
import { authEntryPath } from '@/api/token'
import { orderRefStore } from '@/api/membership'
import { trackEvent } from '@/api/pixels'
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

/** 文本插入 document.write 的 HTML 前转义，避免后端 message 含标签时注入 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/**
 * 下单失败时把刚开的新标签页改写成错误卡片。
 * 用户视线就在这个新页上，直接在这里显示原因，不必回主站找一闪而过的 toast。
 * 新页是 window.open 开的同源空白页，可安全写入；关闭按钮靠 window.close() 关掉脚本打开的窗口。
 */
function writeOrderErrorPage(
  win: Window,
  title: string,
  message: string,
  closeLabel: string,
  lang: string,
): void {
  const doc = win.document
  doc.open()
  doc.write(`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%}
  body{background:#141416;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
  .card{width:100%;max-width:380px;text-align:center}
  .icon{width:64px;height:64px;margin:0 auto 20px;border-radius:50%;background:rgba(255,45,111,.12);display:flex;align-items:center;justify-content:center}
  h1{margin:0 0 12px;font-size:20px}
  p{margin:0 0 28px;font-size:14px;line-height:1.6;color:#a0a0a8}
  button{width:100%;border:0;border-radius:999px;padding:14px 20px;font-size:15px;font-weight:700;color:#fff;background:linear-gradient(90deg,#ff2d6f,#ff6b9d);cursor:pointer}
  button:hover{opacity:.9}
</style>
</head>
<body>
  <div class="card">
    <div class="icon">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ff4d7d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><path d="M12 8v5"/><path d="M12 16.5h.01"/>
      </svg>
    </div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <button type="button" onclick="window.close()">${escapeHtml(closeLabel)}</button>
  </div>
</body>
</html>`)
  doc.close()
  win.focus()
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
  const { t, language } = useI18n()
  const dateLocale = language === 'zh' ? 'zh-CN' : 'en-US'
  useDocumentMeta(t('subscribe.title'))
  // 周期文案，完全由后端 days 派生（用 t 支持中英双语）
  const periodOf = (days: number) => {
    if (days === 7) return t('subscribe.periodWeek')
    if (days === 30) return t('subscribe.periodMonth')
    if (days === 365) return t('subscribe.periodYear')
    if (days % 365 === 0) return `/${days / 365}${t('subscribe.periodYear').replace('/', '')}`
    if (days % 30 === 0) return `/${days / 30}${t('subscribe.periodMonth').replace('/', '')}`
    if (days % 7 === 0) return `/${days / 7}${t('subscribe.periodWeek').replace('/', '')}`
    return t('subscribe.periodDays', { n: days })
  }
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

  // 支付标签页完成后用户切回本页时刷新会员态（支付结果以后端回调为准，这里只触发重拉）
  // 新标签页里拉到的 me 只影响那个标签页，主站这页要靠 focus 事件刷新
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
    ? t('subscribe.payLogin')
    : createOrder.isPending
      ? t('subscribe.payPending')
      : isMember && plan
        ? t('subscribe.payExtend', { price: priceOf(plan), days: plan.days })
        : t('subscribe.payBuy', { price: plan ? priceOf(plan) : '', days: 0 })

  const handlePay = async () => {
    if (!isAuthenticated) {
      navigate(authEntryPath(), { state: { from: '/dashboard/subscribe' } })
      return
    }
    if (!plan || createOrder.isPending) return

    // 发起结账：InitiateCheckout。金额直接用后端的展示价数字串，不在前端换算币种。
    trackEvent('InitiateCheckout', {
      contentIds: [plan.id],
      contentType: 'product',
      value: Number(plan.displayPrice),
      currency: plan.currency,
    })

    // 必须在点击同步栈里开窗，await 之后再开会被浏览器当弹窗拦截
    // 普通新标签页（不指定尺寸）：PC/手机统一，主站订阅页始终保留，支付标签页回跳失败关掉即可
    const win = window.open('', '_blank')
    if (!win) {
      showToast(t('subscribe.popupBlocked'))
      return
    }
    // 先写个过渡提示，避免下单期间新标签页一片空白；失败时直接关闭
    const opening = t('subscribe.openingPage')
    const creating = t('subscribe.creatingOrder')
    win.document.write(
      `<title>${opening}</title><body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;color:#666">${creating}</body>`,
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
      // 用 assign 复用刚开的标签页，而不是再开一个
      const payUrl = `${window.location.origin}/api/pay/${encodeURIComponent(order.id)}`
      win.location.assign(payUrl)
      win.focus()
    } catch (err) {
      // 失败时不要关掉新页——用户视线在这里，直接改写成错误卡片；
      // 主站 toast 保留做双保险（新页没打开或用户切回时仍能看到）。
      const reason = orderErrorText(err)
      writeOrderErrorPage(win, t('subscribe.payFailedTitle'), reason, t('subscribe.closeAndBack'), language)
      showToast(reason)
    }
  }

  const maxDays = plans.length ? Math.max(...plans.map((p) => p.days)) : 0

  return (
    <div className="relative text-ink max-lg:pb-36">
      <div className="relative w-full max-w-6xl">
        {/* 顶部标题区：与其他页面一致左对齐 */}
        <div className="lg:mb-8">
          <h2 className="mb-5 hidden text-3xl font-bold lg:block">{t('subscribe.title')}</h2>
          <p className="mt-4 text-xl font-bold tracking-wide text-white lg:mt-0 lg:text-2xl">
            {t('subscribe.subtitle')}
          </p>
          {isAuthenticated && (
            <p className="mt-2 text-sm text-muted">
              {isMember && expiresAt
                ? t('subscribe.memberUntil', { date: new Date(expiresAt).toLocaleDateString(dateLocale) })
                : t('subscribe.notMember')}
            </p>
          )}
        </div>

        {/* 套餐列表：手机竖排、PC 三列横排铺满 */}
        {isLoading ? (
          <p className="py-16 text-center text-muted">{t('subscribe.loading')}</p>
        ) : isError || plans.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted">{t('subscribe.loadError')}</p>
            <button
              onClick={() => void refetchPlans()}
              className="mt-3 rounded-full border border-line px-5 py-2 text-sm text-ink transition-colors hover:bg-white/5"
            >
              {t('common.retry')}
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
                      {t('subscribe.bestValue')}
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
                      {t('subscribe.validFor', { days: p.days })}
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
              {t('subscribe.currentPlan', { plan: plan ? `${plan.name} · ${priceOf(plan)}` : '—' })}
            </p>
            <p className="mt-1 text-xs text-muted">{t('subscribe.payHint')}</p>
          </div>
          <PayButton
            label={payLabel}
            onPay={handlePay}
            disabled={!plan || createOrder.isPending}
          />
        </div>

        {/* 订阅说明 */}
        <p className="mt-6 text-xs leading-relaxed text-muted lg:text-sm">
          {t('subscribe.note')}
        </p>
      </div>

      {/* 手机底部固定付款栏（PC 已改为内容流内） */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-[#141416]/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 md:px-8 lg:hidden">
        <div className="mx-auto max-w-130">
          <p className="mb-2 text-xs text-muted">
            {t('subscribe.currentPlan', { plan: plan ? `${plan.name} · ${priceOf(plan)}` : '—' })}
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
