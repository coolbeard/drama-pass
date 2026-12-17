/**
 * 个人中心：参考 ReelShort dashboard
 * PC：左侧用户信息 + 订阅卡 + 菜单，右侧由 Outlet 渲染，/dashboard 默认进观看历史。
 * 手机：/dashboard 是外层设置首页（用户信息 + 菜单列表），点某项进子路由，子页带返回头。
 * 收藏 / 历史为真实列表，语言 / 设置 / 反馈 / 政策占位，登录与订阅只做提示。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CaretLeftIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  ClockCounterClockwiseIcon,
  CrownIcon,
  FileTextIcon,
  GearIcon,
  StarIcon,
  TranslateIcon,
} from '@phosphor-icons/react'
import { useFavorites, useProgressList } from '@/hooks/useDramas'
import { useMe } from '@/hooks/useMembership'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'
import { DramaCard } from '@/components/common/DramaCard'
import { SubPageHeader } from '@/components/common/SubPageHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

/** 手机二级页标题：根据当前子路由从菜单里取，避免每个面板重复写返回栏 */
function subTitleOf(pathname: string) {
  const key = pathname.split('/').filter(Boolean)[1]
  // 会员订阅入口在用户卡里，菜单不再列出，但返回栏仍需正确标题
  if (key === 'subscribe') return '会员订阅'
  return DASHBOARD_MENU.find((m) => m.key === key)?.label ?? '个人中心'
}

export type DashboardMenuKey =
  | 'favorites'
  | 'history'
  | 'subscribe'
  | 'language'
  | 'settings'
  | 'feedback'
  | 'policy'

export const DASHBOARD_MENU: Array<{
  key: DashboardMenuKey
  label: string
  desc?: string
  icon: ReactNode
}> = [
  {
    key: 'history',
    label: '观看历史',
    icon: <ClockCounterClockwiseIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'favorites',
    label: '我的收藏',
    icon: <StarIcon size={24} weight="bold" aria-hidden="true" />,
  },
  {
    key: 'language',
    label: '语言',
    desc: '中文',
    icon: <TranslateIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'settings',
    label: '设置',
    icon: <GearIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'feedback',
    label: '反馈',
    icon: <ChatCircleTextIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'policy',
    label: '政策与隐私',
    icon: <FileTextIcon size={24} aria-hidden="true" />,
  },
]

// <1024 与首页共用同一套断点；PC 并排时左侧栏占位，改用 auto-fill 让卡片宽度与首页接近
const GRID_CLASS =
  'grid grid-cols-4 gap-5 max-[720px]:gap-2 max-[512px]:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]'

/** 订阅渐变背景的用户信息卡（PC 侧栏 / 手机设置首页共用） */
function UserCard({ showHint }: { showHint: (msg: string) => void }) {
  const { user, isAuthenticated, logout } = useAuth()
  const { data: me } = useMe()
  const expiresAt = me?.user?.membershipExpiresAt
  const isMember = typeof expiresAt === 'number' && expiresAt > Date.now()
  const [confirmLogout, setConfirmLogout] = useState(false)

  const onLogout = async () => {
    setConfirmLogout(false)
    try {
      await logout()
      showHint('已退出登录')
    } catch {
      showHint('已退出登录')
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#ff5c8a] to-[#e53055] p-5 text-white">
      <CrownIcon
        size={130}
        weight="fill"
        className="pointer-events-none absolute -right-6 -top-9 text-white/10"
        aria-hidden="true"
      />

      <div className="relative flex items-center gap-3.5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl font-bold text-white ring-2 ring-white/40">
          {isAuthenticated && user ? user.username.slice(0, 1).toUpperCase() : 'D'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{isAuthenticated && user ? user.username : '未登录'}</p>
          <p className="text-xs text-white/75">{isAuthenticated && user ? `ID: ${user.id.slice(0, 8)}` : '登录后同步收藏与记录'}</p>
        </div>
        {isAuthenticated ? (
          <button
            onClick={() => setConfirmLogout(true)}
            className="shrink-0 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/30"
          >
            退出
          </button>
        ) : (
          <Link
            to={authEntryPath()}
            state={{ from: '/dashboard' }}
            className="shrink-0 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/30"
          >
            登录
          </Link>
        )}
      </div>

      {/* 退出确认弹窗：防误点，默认不退出；fixed 全屏避免被卡片 overflow 裁切 */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
          onClick={() => setConfirmLogout(false)}
          role="presentation"
        >
          <div
            className="w-full max-w-xs rounded-xl border border-line bg-surface p-5 text-ink shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="退出登录确认"
          >
            <p className="text-base font-semibold">确认退出登录？</p>
            <p className="mt-1.5 text-sm text-muted">退出后需要重新登录才能同步收藏与记录。</p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setConfirmLogout(false)}
                className="flex-1 rounded-full border border-line bg-surface-2 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/10"
              >
                取消
              </button>
              <button
                onClick={onLogout}
                className="flex-1 rounded-full bg-accent py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="my-4 h-px bg-white/20" />

      <div className="relative flex items-center gap-2">
        <CrownIcon size={22} weight="fill" aria-hidden="true" />
        <span className="text-base font-bold">
          {isMember && expiresAt
            ? `会员有效期至 ${new Date(expiresAt).toLocaleDateString('zh-CN')}`
            : '解锁全剧畅看'}
        </span>
      </div>
      <Link
        to="/dashboard/subscribe"
        className="relative mt-3.5 block w-full rounded-full bg-white py-2.5 text-center text-sm font-bold text-[#e53055] transition-transform can-hover:hover:scale-[1.02]"
      >
        {isMember ? '延长有效期' : '立即订阅'}
      </Link>
    </div>
  )
}

/** 菜单列表：PC 竖排在侧栏，手机作为设置首页的主列表，每项对应一个子路由 */
function MenuList() {
  return (
    <nav className="rounded-2xl border border-line bg-surface p-2 lg:p-2.5">
      <div className="flex flex-col gap-1">
        {DASHBOARD_MENU.map((m) => (
          <NavLink
            key={m.key}
            to={`/dashboard/${m.key}`}
            className={({ isActive }) =>
              `flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-left transition-colors ${
                isActive ? 'bg-accent/10' : 'hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={isActive ? 'text-accent' : 'text-muted'}>{m.icon}</span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-base font-medium ${
                      isActive ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    {m.label}
                  </span>
                  {m.desc && <span className="block text-xs text-muted">{m.desc}</span>}
                </span>
                <CaretRightIcon size={18} className="text-muted" aria-hidden="true" />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function Empty({
  icon,
  text,
  actionText = '去发现',
  actionTo = '/',
  actionState,
}: {
  icon: ReactNode
  text: string
  actionText?: string
  actionTo?: string
  actionState?: { from: string }
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line py-20 text-center">
      <span className="text-muted/60">{icon}</span>
      <p className="mt-4 text-sm text-muted">{text}</p>
      <Link
        to={actionTo}
        state={actionState}
        className="mt-4 rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
      >
        {actionText}
      </Link>
    </div>
  )
}

export function DashboardPage() {
  const { pathname } = useLocation()
  const isIndex = pathname === '/dashboard' || pathname === '/dashboard/'
  const [hint, setHint] = useState<string | null>(null)
  const hintTimer = useRef<number | undefined>(undefined)
  const showHint = (msg: string) => {
    setHint(msg)
    window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(null), 2000)
  }
  useEffect(() => () => window.clearTimeout(hintTimer.current), [])

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] max-w-480 flex-col gap-6 px-[5vw] py-6 max-lg:min-h-dvh lg:flex-row lg:gap-8 lg:py-10">
      {/* PC 侧栏：手机隐藏 */}
      <aside className="hidden shrink-0 lg:block lg:w-72">
        <UserCard showHint={showHint} />
        <div className="mt-3">
          <MenuList />
        </div>
      </aside>

      {/* 主区：手机二级页统一用 SubPageHeader，PC 由左侧菜单导航 */}
      <section className="min-w-0 flex-1">
        {!isIndex && <SubPageHeader title={subTitleOf(pathname)} />}
        <Outlet />
      </section>

      {hint && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 z-100 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-sm text-white shadow-lg">
          {hint}
        </div>
      )}
    </div>
  )
}

/** /dashboard index：PC 自动进观看历史，手机显示外层设置首页 */
export function DashboardHome() {
  useDocumentMeta('个人中心')
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
  const [hint, setHint] = useState<string | null>(null)
  const hintTimer = useRef<number | undefined>(undefined)
  const showHint = (msg: string) => {
    setHint(msg)
    window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => setHint(null), 2000)
  }
  useEffect(() => () => window.clearTimeout(hintTimer.current), [])

  if (!isMobile) return <Navigate to="/dashboard/history" replace />

  return (
    <>
      <h1 className="mb-5 text-2xl font-bold">个人中心</h1>
      <div className="flex flex-col gap-4">
        <UserCard showHint={showHint} />
        <MenuList />
      </div>
      {hint && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 z-100 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-sm text-white shadow-lg">
          {hint}
        </div>
      )}
    </>
  )
}

export function FavoritesPanel() {
  useDocumentMeta('我的收藏')
  const { data: favorites, isLoading } = useFavorites()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">我的收藏</h1>
      {isLoading ? (
        <p className="py-12 text-center text-muted">加载中...</p>
      ) : favorites?.length ? (
        <div className={GRID_CLASS}>
          {favorites.map((f) => (
            <DramaCard
              key={f.videoId}
              video={{ id: f.videoId, title: f.title, cover: f.cover }}
              subtitle={`共 ${f.episodeCount} 集`}
            />
          ))}
        </div>
      ) : isAuthenticated ? (
        <Empty
          icon={<StarIcon size={44} weight="regular" aria-hidden="true" />}
          text="还没有收藏，去看一部吧"
        />
      ) : (
        <Empty
          icon={<StarIcon size={44} weight="regular" aria-hidden="true" />}
          text="登录后即可收藏喜欢的短剧"
          actionText="去登录"
          actionTo={authEntryPath()}
          actionState={{ from: '/dashboard/favorites' }}
        />
      )}
    </>
  )
}

export function HistoryPanel() {
  useDocumentMeta('观看历史')
  const { data: history, isLoading } = useProgressList()
  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">观看历史</h1>
      {isLoading ? (
        <p className="py-12 text-center text-muted">加载中...</p>
      ) : history?.length ? (
        <div className={GRID_CLASS}>
          {history.map((h) => (
            <DramaCard
              key={h.videoId}
              video={{ id: h.videoId, title: h.title, cover: h.cover }}
              subtitle={`第 ${h.episodeNumber} 集 · 已看 ${
                h.duration > 0 ? Math.round((h.position / h.duration) * 100) : 0
              }%`}
            />
          ))}
        </div>
      ) : (
        <Empty
          icon={<ClockCounterClockwiseIcon size={44} weight="regular" aria-hidden="true" />}
          text="还没有观看记录，去看一部吧"
        />
      )}
    </>
  )
}

export function PlaceholderPanel({ menuKey }: { menuKey: DashboardMenuKey }) {
  const item = DASHBOARD_MENU.find((m) => m.key === menuKey)
  useDocumentMeta(item?.label)
  return (
    <div className="flex min-h-80 items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/5 text-muted">
          {item?.icon}
        </span>
        <h1 className="mt-4 text-lg font-semibold">{item?.label}</h1>
        <p className="mt-2 text-sm text-muted">功能开发中，敬请期待</p>
      </div>
    </div>
  )
}
