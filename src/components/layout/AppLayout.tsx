/** 全局布局：顶部导航（渐变 header + 搜索） + 内容出口 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { MagnifyingGlassIcon, UserIcon } from '@phosphor-icons/react'
import { useAuthStore } from '@/store/auth'
import { useI18n } from '@/i18n/useI18n'

export function AppLayout() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  // 手机端 dashboard 全部页面（个人中心首页 + 二级页）用页面自身的顶部返回栏，隐藏站点 header
  const isDashboard = /^\/dashboard(\/|$)/.test(pathname)
  const [keyword, setKeyword] = useState('')
  // 滚动后给 header 实体背景，避免内容穿透、提升可读性
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const onSearch = (e: FormEvent) => {
    e.preventDefault()
    const q = keyword.trim()
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/')
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-lg font-semibold transition-colors ${
      isActive
        ? 'text-accent'
        : 'text-muted hover:text-ink'
    }`

  return (
    <div className="min-h-screen">
      <header
        className={`fixed inset-x-0 top-0 z-50 h-16 border-b transition-[border-color] duration-300 lg:h-18 ${
          scrolled ? 'border-line' : 'border-transparent'
        } ${isDashboard ? 'max-lg:hidden' : ''}`}
      >
        {/* 渐变层常驻；实体层用 opacity 淡入，避免背景类型切换时的透明闪帧 */}
        <div className="absolute inset-0 bg-linear-to-b from-black/80 to-transparent" />
        <div
          className={`absolute inset-0 bg-bg/95 shadow-lg shadow-black/20 backdrop-blur-md transition-opacity duration-300 ${
            scrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div className="relative flex h-full items-center justify-between gap-3 px-2 sm:gap-10 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16">
          {/* 左侧组 shrink-0：logo 不被右侧搜索框的 flex-1 挤压（窄屏曾重叠） */}
          <div className="flex shrink-0 items-center gap-10">
            <Link to="/" className="shrink-0 text-xl font-bold tracking-wide sm:text-2xl">
              Drama<span className="text-accent">Pass</span>
            </Link>
            <nav className="flex gap-7 max-sm:hidden">
              <NavLink to="/" end className={navClass}>
                {t('header.home')}
              </NavLink>
              <NavLink to="/dashboard/history" className={navClass}>
                {t('header.history')}
              </NavLink>
            </nav>
          </div>
          {/* 右侧组 flex-1 + justify-end：吃掉 logo 之外的剩余空间，搜索框在其中自适应，不再侵占 logo */}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:gap-6">
            <form
              className="flex h-10 w-80 max-w-[30vw] min-w-0 shrink items-center rounded-full border border-white/40 bg-white/10 py-0 pl-4 pr-1.5 transition-colors hover:border-white/60 hover:bg-white/15 focus-within:border-white/70 focus-within:bg-white/20 max-md:w-[40vw] max-md:max-w-none max-sm:w-auto max-sm:flex-1 max-sm:pl-3"
              onSubmit={onSearch}
              role="search"
            >
              <input
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/60"
                placeholder={t('header.searchPlaceholder')}
                aria-label={t('common.search')}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <button
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                type="submit"
                aria-label={t('common.search')}
              >
                <MagnifyingGlassIcon size={18} weight="bold" aria-hidden="true" />
              </button>
            </form>
            {/* 个人中心入口：所有屏宽统一用头像，登录与否都进 /dashboard（PC 自动进历史，手机停在首页） */}
            <Link
              to="/dashboard"
              aria-label={t('header.profile')}
              className="flex h-10 w-10 overflow-hidden shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#ff8fa8] to-accent text-sm font-bold text-white transition-transform can-hover:hover:scale-105"
            >
              {isAuthenticated && user
                ? user.username.slice(0, 1).toUpperCase()
                : <UserIcon className='w-6 h-6 text-white/50'  weight="fill" aria-hidden="true" />}
            </Link>
          </div>
        </div>
      </header>
      <main className={`min-h-screen ${isDashboard ? 'pt-0 lg:pt-18' : 'pt-16 lg:pt-18'}`}>
        <Outlet />
      </main>
    </div>
  )
}
