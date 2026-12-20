/**
 * 支付回跳结果页：渠道支付完成后浏览器同步跳回这里（returnUrl 指向本页）。
 * 支付结果以后端异步回调为准，本页只轮询订单状态用于展示，不自行判定开通。
 * 订单号定位优先级：URL 的 ref（下单前生成、随 returnUrl 带回，凭它精确找回本单）
 *   → URL 的 orderId（渠道若附加）→ 本地"最近一次"订单号（兜底）。
 * 用 ref 是为了多订单并存时不串单：每次支付跳回时 URL 带各自的 ref。
 */
import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircleIcon, CircleNotchIcon, XCircleIcon } from '@phosphor-icons/react'
import { lastOrderStore, orderRefStore } from '@/api/membership'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useMe, useOrder } from '@/hooks/useMembership'
import { useI18n } from '@/i18n/useI18n'
import type { OrderStatus } from '@/types'

const STATUS_KEY: Record<OrderStatus, string> = {
  pending: 'payResult.pending',
  paid: 'payResult.paid',
  closed: 'payResult.closed',
  refunded: 'payResult.refunded',
}

export function PayResultPage() {
  const { t, language } = useI18n()
  const locale = language === 'zh' ? 'zh-CN' : 'en-US'
  useDocumentMeta(t('payResult.title'))
  const [searchParams] = useSearchParams()
  // ref 精确关联本单（多订单并存不串单）→ 渠道附加的 orderId → 本地最近订单兜底
  const ref = searchParams.get('ref')
  const orderId =
    (ref ? orderRefStore.getByRef(ref) : null) ??
    searchParams.get('orderId') ??
    lastOrderStore.get()
  const { data, isLoading, isError } = useOrder(orderId)
  const { refetch: refetchMe } = useMe()
  const order = data?.order
  const status = order?.status

  // 订单变为已支付时刷新会员态（后端回调落库可能有极短延迟，稍等再拉）
  useEffect(() => {
    if (status !== 'paid') return
    const t = window.setTimeout(() => void refetchMe(), 500)
    return () => window.clearTimeout(t)
  }, [status, refetchMe])

  const icon =
    status === 'paid' ? (
      <CheckCircleIcon size={64} weight="fill" className="text-[#4ecb8f]" />
    ) : status === 'closed' || status === 'refunded' ? (
      <XCircleIcon size={64} weight="fill" className="text-accent" />
    ) : (
      <CircleNotchIcon size={64} className="animate-spin text-[#ffc53d]" />
    )

  const desc =
    status === 'paid'
      ? t('payResult.descPaid')
      : status === 'closed'
        ? t('payResult.descClosed')
        : status === 'refunded'
          ? t('payResult.descRefunded')
          : t('payResult.descPending')

  return (
    <div className="page-in flex min-h-dvh items-center justify-center bg-bg px-6 text-ink">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
        <div className="mx-auto flex h-24 items-center justify-center">{icon}</div>
        <h1 className="mt-2 text-xl font-bold">{orderId ? t(STATUS_KEY[status ?? 'pending']) : t('payResult.notFound')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {orderId ? desc : t('payResult.descNoOrder')}
        </p>

        {status === 'paid' && order && (
          <p className="mt-4 rounded-lg bg-[#4ecb8f]/10 px-3 py-2 text-xs text-[#4ecb8f]">
            {order.planName} · {t('payResult.validUntil', { date: new Date(order.expiresAt).toLocaleDateString(locale) })}
          </p>
        )}
        {isLoading && <p className="mt-4 text-xs text-muted">{t('payResult.querying')}</p>}
        {isError && <p className="mt-4 text-xs text-accent">{t('payResult.queryFail')}</p>}
        {!orderId && <p className="mt-4 text-xs text-muted">{t('payResult.noOrderHint')}</p>}

        <div className="mt-7 flex flex-col gap-3">
          <Link
            to="/"
            className="rounded-full bg-linear-to-r from-[#ff2d6f] to-[#ff6b9d] py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            {t('payResult.backHome')}
          </Link>
          <Link
            to="/dashboard/subscribe"
            className="rounded-full border border-line py-3 text-sm text-ink transition-colors hover:bg-white/5"
          >
            {t('payResult.backSubscribe')}
          </Link>
        </div>
      </div>
    </div>
  )
}
