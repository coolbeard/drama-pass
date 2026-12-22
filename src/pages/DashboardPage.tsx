/**
 * 个人中心：参考 ReelShort dashboard
 * PC：左侧用户信息 + 订阅卡 + 菜单，右侧由 Outlet 渲染，/dashboard 默认进观看历史。
 * 手机：/dashboard 是外层设置首页（用户信息 + 菜单列表），点某项进子路由，子页带返回头。
 * 收藏 / 历史 / 反馈 / 设置 / 语言 / 政策均为真实功能，登录与订阅只做提示。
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
  UserIcon,
} from '@phosphor-icons/react'
import { useFavorites, useProgressList } from '@/hooks/useDramas'
import { useMe } from '@/hooks/useMembership'
import { useAuth } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'
import { DramaCard } from '@/components/common/DramaCard'
import { SubPageHeader } from '@/components/common/SubPageHeader'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { Empty } from '@/components/common/Empty'
import { useI18n } from '@/i18n/useI18n'

/** 手机二级页标题：根据当前子路由从菜单里取，返回 i18n key，渲染时 t() */
function subTitleOf(pathname: string): string {
  const key = pathname.split('/').filter(Boolean)[1]
  // 会员订阅入口在用户卡里，菜单不再列出，但返回栏仍需正确标题
  if (key === 'subscribe') return 'dashboard.subscribe'
  return DASHBOARD_MENU.find((m) => m.key === key)?.label ?? 'dashboard.profile'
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
    label: 'dashboard.history',
    icon: <ClockCounterClockwiseIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'favorites',
    label: 'dashboard.favorites',
    icon: <StarIcon size={24} weight="bold" aria-hidden="true" />,
  },
  {
    key: 'language',
    label: 'dashboard.language',
    desc: 'language.currentShort',
    icon: <TranslateIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'settings',
    label: 'dashboard.settings',
    icon: <GearIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'feedback',
    label: 'dashboard.feedback',
    icon: <ChatCircleTextIcon size={24} aria-hidden="true" />,
  },
  {
    key: 'policy',
    label: 'dashboard.policy',
    icon: <FileTextIcon size={24} aria-hidden="true" />,
  },
]

// <1024 与首页共用同一套断点；PC 并排时左侧栏占位，改用 auto-fill 让卡片宽度与首页接近
const GRID_CLASS =
  'grid grid-cols-4 gap-5 max-[720px]:gap-2 max-[512px]:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]'

/** 订阅渐变背景的用户信息卡（PC 侧栏 / 手机设置首页共用） */
function UserCard({ showHint }: { showHint: (msg: string) => void }) {
  const { t, language } = useI18n()
  const dateLocale = language === 'zh' ? 'zh-CN' : 'en-US'
  const { user, isAuthenticated, logout } = useAuth()
  const { data: me } = useMe()
  const expiresAt = me?.user?.membershipExpiresAt
  const isMember = typeof expiresAt === 'number' && expiresAt > Date.now()
  const [confirmLogout, setConfirmLogout] = useState(false)

  const onLogout = async () => {
    setConfirmLogout(false)
    try {
      await logout()
      showHint(t('dashboard.loggedOut'))
    } catch {
      showHint(t('dashboard.loggedOut'))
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
          {isAuthenticated && user ? (
            user.username.slice(0, 1).toUpperCase()
          ) : (
            <UserIcon size={32} weight="fill" className="text-white/80" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{isAuthenticated && user ? user.username : t('dashboard.notLogin')}</p>
          <p className="text-xs text-white/75">{isAuthenticated && user ? `ID: ${user.id.slice(0, 8)}` : t('dashboard.loginSyncHint')}</p>
        </div>
        {isAuthenticated ? (
          <button
            onClick={() => setConfirmLogout(true)}
            className="shrink-0 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/30"
          >
            {t('common.logout')}
          </button>
        ) : (
          <Link
            to={authEntryPath()}
            state={{ from: '/dashboard' }}
            className="shrink-0 rounded-full bg-white/20 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/30"
          >
            {t('common.login')}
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
            aria-label={t('dashboard.logoutConfirm')}
          >
            <p className="text-base font-semibold">{t('dashboard.logoutConfirm')}</p>
            <p className="mt-1.5 text-sm text-muted">{t('dashboard.logoutDesc')}</p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setConfirmLogout(false)}
                className="flex-1 rounded-full border border-line bg-surface-2 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/10"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={onLogout}
                className="flex-1 rounded-full bg-accent py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover"
              >
                {t('dashboard.confirmLogout')}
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
            ? t('dashboard.memberUntil', { date: new Date(expiresAt).toLocaleDateString(dateLocale) })
            : t('dashboard.unlockAll')}
        </span>
      </div>
      <Link
        to="/dashboard/subscribe"
        className="relative mt-3.5 block w-full rounded-full bg-white py-2.5 text-center text-sm font-bold text-[#e53055] transition-transform can-hover:hover:scale-[1.02]"
      >
        {isMember ? t('dashboard.extendValidity') : t('common.subscribeNow')}
      </Link>
    </div>
  )
}

/** 菜单列表：PC 竖排在侧栏，手机作为设置首页的主列表，每项对应一个子路由 */
function MenuList() {
  const { t } = useI18n()
  return (
    <>
      <nav className="flex flex-col gap-0.5 rounded-2xl border border-line bg-surface p-1.5 lg:gap-1 lg:p-2.5">
        {DASHBOARD_MENU.map((m) => (
          <NavLink
            key={m.key}
            to={`/dashboard/${m.key}`}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-left font-medium transition-colors lg:gap-3.5 lg:rounded-xl lg:px-5 lg:py-3.5 ${
                isActive ? 'bg-accent/10 text-accent' : 'hover:bg-white/5'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className={isActive ? 'text-accent' : 'text-muted'}>{m.icon}</span>
                <span className="min-w-0 flex-1">
                  {t(m.label)}
                  {m.desc && <span className="block text-xs font-normal text-muted">{t(m.desc)}</span>}
                </span>
                <CaretRightIcon size={18} className="text-muted" aria-hidden="true" />
              </>
            )}
          </NavLink>
        ))}
      </nav>
      {/* 部署版本号：编译期注入，放在菜单卡片外、淡淡一行，不占菜单空间 */}
      <div className="text-center text-xs text-muted/40 lg:mt-2 lg:px-1">
        v{__APP_VERSION__}
      </div>
    </>
  )
}

export function DashboardPage() {
  const { t } = useI18n()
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
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] max-w-480 flex-col gap-6 px-2 py-6 max-lg:min-h-dvh sm:px-4 lg:flex-row lg:gap-8 lg:px-10 lg:py-10 xl:px-12 2xl:px-16">
      {/* PC 侧栏：手机隐藏 */}
      <aside className="hidden shrink-0 lg:block lg:w-72">
        <UserCard showHint={showHint} />
        <div className="mt-3">
          <MenuList />
        </div>
      </aside>

      {/* 主区：手机端个人中心（首页 + 二级页）统一用 SubPageHeader，PC 由左侧菜单导航。
          key=pathname 让切子菜单时只有内容重挂载播放淡入，左侧栏不动。 */}
      <section className="min-w-0 flex-1">
        <SubPageHeader title={t(subTitleOf(pathname))} fallbackTo={isIndex ? '/' : '/dashboard'} />
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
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
  const { t } = useI18n()
  useDocumentMeta(t('dashboard.profile'))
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
  const { t } = useI18n()
  useDocumentMeta(t('dashboard.favorites'))
  const { data: favorites, isLoading } = useFavorites()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">{t('dashboard.favorites')}</h1>
      {isLoading ? (
        <p className="py-12 text-center text-muted">{t('common.loading')}</p>
      ) : favorites?.length ? (
        <div className={GRID_CLASS}>
          {favorites.map((f) => (
            <DramaCard
              key={f.videoId}
              video={{ id: f.videoId, title: f.title, cover: f.cover }}
              subtitle={t('dashboard.totalEpisodes', { n: f.episodeCount })}
            />
          ))}
        </div>
      ) : isAuthenticated ? (
        <Empty
          icon={<StarIcon size={44} weight="regular" aria-hidden="true" />}
          text={t('dashboard.favEmpty')}
        />
      ) : (
        <Empty
          icon={<StarIcon size={44} weight="regular" aria-hidden="true" />}
          text={t('dashboard.favLoginEmpty')}
          actionText={t('common.goLogin')}
          actionTo={authEntryPath()}
          actionState={{ from: '/dashboard/favorites' }}
        />
      )}
    </>
  )
}

export function HistoryPanel() {
  const { t } = useI18n()
  useDocumentMeta(t('dashboard.history'))
  const { data: history, isLoading } = useProgressList()
  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">{t('dashboard.history')}</h1>
      {isLoading ? (
        <p className="py-12 text-center text-muted">{t('common.loading')}</p>
      ) : history?.length ? (
        <div className={GRID_CLASS}>
          {history.map((h) => (
            <DramaCard
              key={h.videoId}
              video={{ id: h.videoId, title: h.title, cover: h.cover }}
              subtitle={t('dashboard.progress', {
                n: h.episodeNumber,
                pct: h.duration > 0 ? Math.round((h.position / h.duration) * 100) : 0,
              })}
            />
          ))}
        </div>
      ) : (
        <Empty
          icon={<ClockCounterClockwiseIcon size={44} weight="regular" aria-hidden="true" />}
          text={t('dashboard.historyEmpty')}
        />
      )}
    </>
  )
}
