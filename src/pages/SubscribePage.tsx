/**
 * 会员订阅页（周/月/年套餐）。
 * 支付未接入：点击付款只做占位提示；套餐与价格集中在这里，接支付时只需替换 price。
 * 手机：竖排套餐 + 底部固定付款栏；PC：左对齐标题 + 三列套餐 + 内容流付款卡。
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CrownIcon } from '@phosphor-icons/react'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'

interface Plan {
  key: string
  name: string
  price: string
  originalPrice?: string
  period: string
  /** 折算单价文案 */
  per: string
  /** 立省文案：与原价一起展示，不占角标 */
  saveText?: string
  /** 右上角标文案 */
  badge?: string
  badgeTone?: 'hot' | 'save'
  showCountdown?: boolean
}

const PLANS: Plan[] = [
  {
    key: 'week',
    name: '包周会员',
    price: '$14.99',
    period: '/周',
    per: '≈ $2.14/天',
    badge: '即刻畅看',
    badgeTone: 'hot',
    showCountdown: true,
  },
  {
    key: 'month',
    name: '包月会员',
    price: '$29.99',
    period: '/月',
    per: '≈ $1.00/天',
  },
  {
    key: 'year',
    name: '包年会员',
    price: '$69.99',
    originalPrice: '$699.99',
    period: '/年',
    per: '≈ $5.8/月',
    saveText: '立省 90%',
    badge: '最划算',
    badgeTone: 'hot',
  },
]

/** 付款按钮：手机放底部固定栏、PC 跟在套餐下方 */
function PayButton({ label, onPay }: { label: string; onPay: () => void }) {
  return (
    <button
      onClick={onPay}
      className="w-full shrink-0 rounded-full bg-linear-to-r from-[#ff2d6f] to-[#ff6b9d] py-3.5 text-center text-base font-bold text-white transition-opacity hover:opacity-90 lg:max-w-sm"
    >
      {label}
    </button>
  )
}

/** 优惠倒计时：从 12:26 开始，到 0 停在 00:00:00 */
function useCountdown() {
  const [left, setLeft] = useState(12 * 60 + 26)
  useEffect(() => {
    const timer = window.setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const h = String(Math.floor(left / 3600)).padStart(2, '0')
  const m = String(Math.floor((left % 3600) / 60)).padStart(2, '0')
  const s = String(left % 60).padStart(2, '0')
  return `${h} : ${m} : ${s}`
}

export function SubscribePanel() {
  const [selected, setSelected] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const countdown = useCountdown()

  const showToast = (msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2200)
  }
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const plan = PLANS[selected]
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const payLabel = isAuthenticated ? `${plan.price} 立即支付` : '登录后立即支付'
  const handlePay = () => {
    if (!isAuthenticated) {
      navigate(authEntryPath(), { state: { from: '/dashboard/subscribe' } })
      return
    }
    showToast('支付功能即将开放')
  }

  return (
    <div className="relative text-ink max-lg:pb-36">
      <div className="relative w-full max-w-6xl">
        {/* 顶部标题区：与其他页面一致左对齐 */}
        <div className="lg:mb-8">
          <h2 className="mb-5 hidden text-3xl font-bold lg:block">会员订阅</h2>
          <p className="mt-4 text-xl font-bold tracking-wide text-white lg:mt-0 lg:text-2xl">
            开通会员，全站短剧畅看
          </p>
        </div>

        {/* 套餐列表：手机竖排、PC 三列横排铺满 */}
        <div className="mt-6 grid grid-cols-1 gap-3 lg:mt-0 lg:grid-cols-3 lg:gap-5">
          {PLANS.map((p, i) => {
            const active = i === selected
            return (
              <button
                key={p.key}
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
                {/* 右上角标 */}
                {p.badge && (
                  <span
                    className={`absolute right-0 top-0 rounded-bl-lg px-2 py-0.5 text-xs font-bold ${
                      p.badgeTone === 'save'
                        ? 'bg-[#ffe234] text-[#1a1a12]'
                        : 'bg-[#ff2d6f] text-white'
                    }`}
                  >
                    {p.badge}
                  </span>
                )}
                <div className="relative flex flex-1 flex-col">
                  <div className="text-sm font-semibold text-white lg:text-base">{p.name}</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-white lg:text-3xl">{p.price}</span>
                    {p.originalPrice && (
                      <span className="text-xs text-muted line-through">{p.originalPrice}</span>
                    )}
                    <span className="text-xs text-muted">{p.period}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-[#ffd166]">{p.per}</span>
                    {p.saveText && (
                      <span className="rounded bg-[#ff2d6f]/15 px-1.5 py-0.5 text-xs font-semibold text-[#ff6b9d]">
                        {p.saveText}
                      </span>
                    )}
                  </div>
                  {p.showCountdown && (
                    <div className="mt-2 inline-flex self-start items-center gap-1.5 rounded-md bg-black/50 px-2 py-1 font-mono text-sm tracking-wider text-white">
                      {countdown.split(' : ').map((seg, idx) => (
                        <span key={idx} className="flex items-center gap-1.5">
                          <span className="rounded bg-[#e9e9ef] px-1.5 py-0.5 text-[#1a1a12]">
                            {seg}
                          </span>
                          {idx < 2 && <span className="text-white/70">:</span>}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-auto pt-2 text-xs text-muted">
                    • 自动续订 · 随时取消
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* PC 付款区：当前套餐在上、按钮放最后 */}
        <div className="mt-6 hidden flex-col items-start gap-3 lg:flex">
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-white">当前套餐：{plan.name}</p>
            <p className="mt-1 text-xs text-muted">自动续订 · 随时取消</p>
          </div>
          <PayButton label={payLabel} onPay={handlePay} />
        </div>

        {/* 订阅说明：一行轻量提示 */}
        <p className="mt-6 text-xs leading-relaxed text-muted lg:text-sm">
          优惠期结束后按原价续订，可在个人中心的会员订阅页随时取消。
        </p>
      </div>

      {/* 手机底部固定付款栏（PC 已改为内容流内） */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-[#141416]/95 px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto max-w-130">
          <p className="mb-2 text-xs text-muted">当前套餐：{plan.name}</p>
          <PayButton label={payLabel} onPay={handlePay} />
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
