/**
 * 播放页（布局参考 flextv.cc）：左侧播放器 + 叠层上下集按钮，右侧标题/简介/选集
 * 选集规则：URL 指定了就播那集；否则有观看进度接着播，没进度从第 1 集开始
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { trackEvent } from '@/api/pixels'
import {
  CaretDownIcon,
  CaretUpIcon,
  CrownIcon,
  FilmSlateIcon,
  ListIcon,
  LockKeyIcon,
  SkipForwardIcon,
  StarIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react'
import { HlsPlayer } from '@/components/player/HlsPlayer'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'
import { useMe } from '@/hooks/useMembership'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useI18n } from '@/i18n/useI18n'
import {
  useIsFavorite,
  useProgress,
  useSaveProgress,
  useToggleFavorite,
  useVideoDetail,
} from '@/hooks/useDramas'

export function WatchPage() {
  const { t } = useI18n()
  const { dramaId = '', episodeParam } = useParams()
  const navigate = useNavigate()
  // 返回：有站内上一页就退回，直接打开详情链接（无历史）则回首页
  const handleBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx
    if (idx && idx > 0) {
      navigate(-1)
    } else {
      navigate('/', { replace: true })
    }
  }
  const [descExpanded, setDescExpanded] = useState(false)
  // 手机端选集抽屉：开关 + 当前 tab（选集 / 简介）
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<'episodes' | 'desc'>('episodes')
  // 付费集点击后弹出的会员提示弹窗
  const [memberModal, setMemberModal] = useState<number | null>(null)
  // 未登录点收藏时弹出的登录提示
  const [loginHint, setLoginHint] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const videoId = Number(dramaId)
  const { data: detail, isLoading } = useVideoDetail(videoId)
  const { data: progress } = useProgress(videoId)
  const { mutate: saveProgress } = useSaveProgress(videoId)
  const { data: isFavorite } = useIsFavorite(videoId)
  const { mutate: toggleFavorite } = useToggleFavorite()
  const { data: me, isLoading: meLoading } = useMe()
  const expiresAt = me?.user?.membershipExpiresAt
  const isMember = typeof expiresAt === 'number' && expiresAt > Date.now()
  // 已登录但会员态未回来前，先等一下再判断权限，避免会员被短暂误判为未解锁、播放器被卸载重建
  const checkingMembership = isAuthenticated && meLoading

  const episodes = detail?.episodes ?? []
  const freeEpisodes = episodes.filter((e) => e.isFree)
  const lastFreeEpisode = freeEpisodes[freeEpisodes.length - 1]?.episodeNumber
  // 是否需要会员才能看：免费集任何人可看，其余需有效会员
  const needsMembership = (ep?: { isFree: boolean }) => !!ep && !ep.isFree && !isMember
  // 续播进度若落在无权限的付费集，回退到最后一集免费集；URL 显式指定则保留（由解锁提示页处理）
  const savedEpisode = progress?.episodeNumber
  const resumeEpisode =
    savedEpisode && needsMembership(episodes.find((e) => e.episodeNumber === savedEpisode))
      ? lastFreeEpisode
      : savedEpisode
  // 目标集数：URL 参数 > 本地进度 > 第一集
  const targetEpisode =
    (episodeParam ? Number(episodeParam) : undefined) ??
    resumeEpisode ??
    episodes[0]?.episodeNumber

  // 首次进入（无集数参数）把真实集数写回地址栏，方便刷新/分享定位
  // 会员态未确定前不写，否则会员的续播进度会被当成无权限而回退到免费集
  useEffect(() => {
    if (!checkingMembership && detail && !episodeParam && targetEpisode) {
      navigate(`/watch/${videoId}/${targetEpisode}`, { replace: true })
    }
  }, [checkingMembership, detail, episodeParam, targetEpisode, videoId, navigate])

  // 换剧时收起简介
  useEffect(() => setDescExpanded(false), [videoId])

  // 打开短剧详情：ViewContent。同一剧只上报一次（切集/StrictMode 双跑不重复）
  const trackedDramaId = useRef<number | null>(null)
  useEffect(() => {
    if (!detail || trackedDramaId.current === detail.id) return
    trackedDramaId.current = detail.id
    trackEvent('ViewContent', {
      contentIds: [detail.id],
      contentType: 'product',
      contentName: detail.title,
    })
  }, [detail])

  // 浏览器标签显示当前剧名与集数，description 取剧情简介；离开播放页自动恢复默认
  useDocumentMeta(
    detail?.title ? `${detail.title} ${t('watch.episodeLabel', { n: targetEpisode ?? 1 })}` : undefined,
    detail?.description?.slice(0, 100),
  )

  // 加载骨架：与正常播放页同结构（左播放器 + 右信息栏），手机端右栏隐藏，避免加载完跳动
  const loadingSkeleton = (
    <div className="page-in mx-auto grid h-dvh max-w-480 grid-cols-[1fr_400px] overflow-hidden max-lg:grid-cols-1">
      <div className="flex flex-col items-center justify-center gap-4 bg-black">
        <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-accent" />
        <p className="text-sm text-muted">{t('common.loading')}</p>
      </div>
      <div className="hidden h-full flex-col gap-5 border-l border-line bg-bg p-5 lg:flex">
        <div className="h-6 w-2/3 animate-pulse rounded bg-surface-2" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
        <div className="mt-2 space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-surface-2" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-surface-2" />
        </div>
        <div className="mt-4 grid grid-cols-6 gap-2">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded bg-surface-2" />
          ))}
        </div>
      </div>
    </div>
  )

  // 页面级错误态：与付费解锁页同风格（图标 + 标题 + 说明 + 行动按钮）
  const statusBox = (icon: ReactNode, title: string, hint: string) => (
    <div className="page-in flex min-h-dvh items-center justify-center bg-bg px-6">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/5 text-muted">
          {icon}
        </span>
        <h1 className="mt-5 text-xl font-semibold text-ink">{title}</h1>
        <p className="mt-2 text-sm text-muted">{hint}</p>
        <button
          onClick={handleBack}
          className="mt-7 rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
        >
          {t('common.back')}
        </button>
      </div>
    </div>
  )

  if (isLoading || checkingMembership) return loadingSkeleton
  if (!detail) return statusBox(<FilmSlateIcon size={32} aria-hidden="true" />, t('watch.notFound'), t('watch.notFoundHint'))

  const episode = episodes.find((e) => e.episodeNumber === targetEpisode)
  if (!episode) return statusBox(<FilmSlateIcon size={32} aria-hidden="true" />, t('watch.episodeNotFound'), t('watch.episodeNotFoundHint'))
  if (!episode.url) return statusBox(<WarningCircleIcon size={32} aria-hidden="true" />, t('watch.noResource'), t('watch.noResourceHint'))

  const currentIdx = episodes.findIndex((e) => e.episodeNumber === episode.episodeNumber)
  const prev = episodes[currentIdx - 1]
  const next = episodes[currentIdx + 1]
  // 切集用 replace：不新增历史记录，返回时直接回到进入播放页前的那个页面
  // 无权限的付费集仍可点击：列表 / 上下集 / 下一集统一弹会员提示，不跳转；会员则正常播放
  const goEpisode = (n?: number) => {
    if (!n) return
    const target = episodes.find((e) => e.episodeNumber === n)
    if (!target) return
    if (needsMembership(target)) {
      setMemberModal(n)
      return
    }
    navigate(`/watch/${videoId}/${n}`, { replace: true })
    setDrawerOpen(false)
  }

  // 收藏 / 取消收藏（后端同步，未登录弹提示去登录）
  const handleToggleFavorite = () => {
    if (!detail) return
    if (!isAuthenticated) {
      setLoginHint(true)
      return
    }
    toggleFavorite({
      videoId,
      title: detail.title,
      cover: detail.cover,
      episodeCount: detail.totalEpisodes,
      favorited: isFavorite,
    })
  }

  // 直接打开无权限的付费集地址：显示会员提示，不初始化播放器；会员则正常进入
  if (needsMembership(episode)) {
    const firstFree = freeEpisodes[0]?.episodeNumber
    return (
      <div className="relative mx-auto flex h-dvh max-w-480 flex-col items-center justify-center gap-4 bg-black px-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-accent">
          <LockKeyIcon size={30} weight="fill" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold text-ink">
          {t('watch.needSubscribe', { n: episode.episodeNumber })}
        </h1>
        <p className="max-w-sm text-sm text-muted">{t('watch.subscribeHint')}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => navigate('/dashboard/subscribe')}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
          >
            {t('common.subscribeNow')}
          </button>
          {firstFree && (
            <button
              onClick={() => goEpisode(firstFree)}
              className="rounded-lg bg-white/10 px-5 py-2.5 text-sm text-ink transition-colors hover:bg-white/15"
            >
              {t('watch.startFrom', { n: firstFree })}
            </button>
          )}
        </div>
      </div>
    )
  }

  // 会员占位弹窗：点击付费集时弹出，关闭后继续看当前集
  const memberModalNode = memberModal ? (
    <div
      className="fixed inset-0 z-300 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
      onClick={() => setMemberModal(null)}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-line bg-surface p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
          <LockKeyIcon size={28} weight="fill" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-ink">{t('watch.thisEpisodeNeed')}</h2>
        <p className="mt-2 text-sm text-muted">{t('watch.episodeSubscribeHint', { n: memberModal })}</p>
        <div className="mt-5 flex gap-3">
          <button
            onClick={() => setMemberModal(null)}
            className="flex-1 rounded-lg bg-white/10 py-2.5 text-sm text-ink transition-colors hover:bg-white/15"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={() => navigate('/dashboard/subscribe')}
            className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
          >
            {t('common.subscribeNow')}
          </button>
        </div>
      </div>
    </div>
  ) : null

  // 未登录收藏提示：确认后跳登录/注册页并记住来源，登录回来可继续收藏
  const loginHintNode = loginHint ? (
    <div
      className="fixed inset-0 z-300 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
      onClick={() => setLoginHint(false)}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-line bg-surface p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ffc53d]/15 text-[#ffc53d]">
          <StarIcon size={28} weight="fill" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-ink">{t('watch.loginToFav')}</h2>
        <p className="mt-2 text-sm text-muted">{t('watch.loginToFavHint')}</p>
        <div className="mt-5 flex gap-3">
          <button
            onClick={() => setLoginHint(false)}
            className="flex-1 rounded-lg bg-white/10 py-2.5 text-sm text-ink transition-colors hover:bg-white/15"
          >
            {t('watch.notNow')}
          </button>
          <button
            onClick={() => {
              setLoginHint(false)
              navigate(authEntryPath(), {
                state: { from: `/watch/${videoId}${episodeParam ? `/${episodeParam}` : ''}` },
              })
            }}
            className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
          >
            {t('common.goLogin')}
          </button>
        </div>
      </div>
    </div>
  ) : null

  // 选集网格（PC 右栏 / 手机抽屉共用）：选中项高亮
  const episodeGrid = (cols: string) => (
    <div className={`grid ${cols} gap-2`}>
      {episodes.map((ep) => {
        const active = ep.episodeNumber === episode.episodeNumber
        const paid = !ep.isFree
        return (
          <button
            key={ep.episodeNumber}
            onClick={() => goEpisode(ep.episodeNumber)}
            title={
              paid
                ? isMember
                  ? t('watch.epTitleMember', { n: ep.episodeNumber })
                  : t('watch.epTitleNeed', { n: ep.episodeNumber })
                : ep.title
            }
            aria-label={
              paid
                ? isMember
                  ? t('watch.epLabelMember', { n: ep.episodeNumber })
                  : t('watch.epLabelNeed', { n: ep.episodeNumber })
                : undefined
            }
            className={`relative flex h-11 items-center justify-center rounded-lg text-sm transition-colors ${
              active
                ? 'border border-accent bg-accent/10 font-semibold text-accent'
                : 'bg-white/5 text-ink hover:bg-white/10'
            }`}
          >
            {ep.episodeNumber}
            {/* 付费集：会员显示金色皇冠（未选中调淡、选中亮金），非会员显示锁 */}
            {paid &&
              (isMember ? (
                <CrownIcon
                  size={11}
                  weight="fill"
                  aria-hidden="true"
                  className={`absolute right-1 top-1 ${active ? 'text-[#ffd166]' : 'text-[#ffc53d]/50'}`}
                />
              ) : (
                <LockKeyIcon
                  size={11}
                  weight="fill"
                  aria-hidden="true"
                  className={`absolute right-1 top-1 ${active ? 'text-accent' : 'text-accent/80'}`}
                />
              ))}
          </button>
        )
      })}
    </div>
  )

  // 剧情简介（PC 右栏 / 手机抽屉共用）：3 行截断 + 展开/收起
  const descBlock = () => (
    <>
      <p
        className={`text-justify text-sm leading-5.5 text-muted ${
          descExpanded ? '' : 'line-clamp-3'
        }`}
      >
        {detail.description || t('common.noDesc')}
      </p>
      {detail.description && (
        <button
          className="mt-1 text-xs text-muted transition-colors hover:text-accent"
          onClick={() => setDescExpanded((v) => !v)}
        >
          {descExpanded ? t('watch.collapse') : t('watch.expand')}
        </button>
      )}
    </>
  )

  // 上下集按钮：右侧成一组、一上一下（上一集在上，下一集在下），仅 PC 显示
  const navBtn = (dir: 'prev' | 'next', target?: number) => (
    <button
      onClick={() => goEpisode(target)}
      disabled={!target}
      className="group pointer-events-auto relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white shadow-lg shadow-black/40 backdrop-blur-md transition-all hover:bg-white/20 disabled:pointer-events-none disabled:opacity-25"
      aria-label={dir === 'prev' ? t('common.prevEpisode') : t('common.nextEpisode')}
    >
      {dir === 'prev' ? (
        <CaretUpIcon size={20} weight="bold" aria-hidden="true" />
      ) : (
        <CaretDownIcon size={20} weight="bold" aria-hidden="true" />
      )}
      <span className="pointer-events-none absolute right-12 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-[#1a1a1a] px-3 py-1 text-xs opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
        {dir === 'prev' ? t('common.prevEpisode') : t('common.nextEpisode')}
      </span>
    </button>
  )

  return (
    /* overflow-hidden：抽屉关闭时 translate-y-full 移到视口下方，仍会撑开页面可滚动区域，
       导致首次进入能滑下去看到隐藏的选集面板；裁剪掉溢出，播放页保持满屏不可整体滚动。
       右栏选集/抽屉内容各自的 overflow-y-auto 不受影响 */
    <div className="page-in relative mx-auto grid h-dvh max-w-480 grid-cols-[1fr_400px] overflow-hidden max-lg:grid-cols-1">
      {/* 左：播放器占满整栏；PC 右侧上下集按钮，手机端右下抖音式操作栏 */}
      <div className="relative flex items-center justify-center bg-black">
        <div className="h-full w-full">
          <HlsPlayer
            videoId={videoId}
            episodeNumber={episode.episodeNumber}
            episodeTitle={`${detail.title} · ${episode.title}`}
            url={episode.url}
            progress={progress}
            onBack={handleBack}
            episodeLabel={t('watch.episodeLabel', { n: episode.episodeNumber })}
            onEnded={() => goEpisode(next?.episodeNumber)}
            onProgress={(position, duration) =>
              saveProgress({
                episodeNumber: episode.episodeNumber,
                position,
                duration,
                title: detail.title,
                cover: detail.cover,
              })
            }
          />
        </div>
        {/* 上下集按钮：播放器右侧一上一下，浮层不占位置，仅 PC 显示 */}
        <div className="pointer-events-none absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
          {navBtn('prev', prev?.episodeNumber)}
          {navBtn('next', next?.episodeNumber)}
        </div>

        {/* 手机端右下操作栏（抖音式）：收藏占位 + 选集 + 下一集，仅手机显示 */}
        <div className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-5 lg:hidden">
          <button
            onClick={handleToggleFavorite}
            aria-label={isFavorite ? t('common.unfavorite') : t('common.favorite')}
            className={`flex flex-col items-center gap-1 drop-shadow-lg ${
              isFavorite ? 'text-[#ffc53d]' : 'text-white'
            }`}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
              <StarIcon
                size={24}
                weight={isFavorite ? 'fill' : 'regular'}
                aria-hidden="true"
              />
            </span>
            <span className="text-xs">{isFavorite ? t('common.favorited') : t('common.favorite')}</span>
          </button>
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label={t('common.episodes')}
            className="flex flex-col items-center gap-1 text-white drop-shadow-lg"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
              <ListIcon size={24} weight="bold" aria-hidden="true" />
            </span>
            <span className="text-xs">{t('common.episodes')}</span>
          </button>
          <button
            onClick={() => goEpisode(next?.episodeNumber)}
            disabled={!next}
            aria-label={t('common.nextEpisode')}
            className="flex flex-col items-center gap-1 text-white drop-shadow-lg disabled:opacity-40"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
              <SkipForwardIcon size={22} weight="fill" aria-hidden="true" />
            </span>
            <span className="text-xs">{t('common.nextEpisode')}</span>
          </button>
        </div>
      </div>

      {/* 右：标题 / 标签 / 简介 / 选集（手机端隐藏，改由顶部栏 + 抽屉承载） */}
      <div className="hidden h-full flex-col border-l border-line bg-bg lg:flex">
        <div className="border-b border-line p-5">
          <div className="flex items-start justify-between gap-3">
            <h1 className="mb-1 text-xl font-bold leading-snug">{detail.title}</h1>
            <button
              onClick={handleToggleFavorite}
              aria-label={isFavorite ? t('common.unfavorite') : t('common.favorite')}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                isFavorite
                  ? 'border-[#ffc53d]/60 bg-[#ffc53d]/10 text-[#ffc53d]'
                  : 'border-line bg-white/5 text-muted hover:text-ink'
              }`}
            >
              <StarIcon
                size={15}
                weight={isFavorite ? 'fill' : 'regular'}
                aria-hidden="true"
              />
              {isFavorite ? t('common.favorited') : t('common.favorite')}
            </button>
          </div>
          <p className="text-sm text-muted">
            {t('watch.episodeLabel', { n: episode.episodeNumber })} · {t('watch.totalEpisodes', { n: detail.totalEpisodes })}
            {detail.score > 0 && <span className="ml-2 text-[#ffc53d]">★ {detail.score}</span>}
          </p>

          {/* 标签（仿参考站金色药丸） */}
          {detail.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.tags.map((tag) => (
                <span
                  key={tag}
                  className="max-w-30 truncate rounded bg-[#ffe9b41a] px-3 py-1 text-xs text-[#ffe9b4]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* 剧情简介：3 行截断 + 展开/收起 */}
          <div className="mt-4">
            <h2 className="mb-1.5 text-sm font-semibold">{t('watch.synopsis')}</h2>
            {descBlock()}
          </div>
        </div>

        {/* 选集：6 列网格 */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t('watch.allEpisodes')}</h2>
            <span className="text-xs text-muted">{t('watch.totalEpisodes', { n: detail.totalEpisodes })}</span>
          </div>
          {episodeGrid('grid-cols-6')}
        </div>
      </div>

      {/* 手机端选集抽屉：底部弹出，左右 tab 切换选集 / 简介。
          z-[200] 要高于 ArtPlayer 内部层（最高 z-120），否则控制条会穿透抽屉 */}
      <div
        className={`absolute inset-0 z-200 lg:hidden ${drawerOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!drawerOpen}
      >
        {/* 遮罩 */}
        <div
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-black/70 transition-opacity duration-300 ${
            drawerOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* 抽屉面板 */}
        <div
          className={`absolute inset-x-0 bottom-0 flex h-[78dvh] flex-col rounded-t-2xl border-t border-line bg-surface shadow-[0_-8px_30px_rgba(0,0,0,0.5)] transition-transform duration-300 ease-out ${
            drawerOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          {/* tab 头：选集 / 简介 */}
          <div className="flex items-center justify-between border-b border-line px-5">
            <div className="flex gap-6">
              <button
                onClick={() => setDrawerTab('episodes')}
                className={`border-b-2 py-3 text-sm font-medium transition-colors ${
                  drawerTab === 'episodes'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-muted'
                }`}
              >
                {t('watch.episodesTab')}
              </button>
              <button
                onClick={() => setDrawerTab('desc')}
                className={`border-b-2 py-3 text-sm font-medium transition-colors ${
                  drawerTab === 'desc'
                    ? 'border-accent text-accent'
                    : 'border-transparent text-muted'
                }`}
              >
                {t('watch.descTab')}
              </button>
            </div>
            <button
              onClick={() => setDrawerOpen(false)}
              aria-label={t('common.close')}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-ink"
            >
              <XIcon size={20} aria-hidden="true" />
            </button>
          </div>

          {/* tab 内容 */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {drawerTab === 'episodes' ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{t('watch.allEpisodes')}</h2>
                  <span className="text-xs text-muted">{t('watch.totalEpisodes', { n: detail.totalEpisodes })}</span>
                </div>
                {episodeGrid('grid-cols-6')}
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold leading-snug">{detail.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {t('watch.episodeLabel', { n: episode.episodeNumber })} · {t('watch.totalEpisodes', { n: detail.totalEpisodes })}
                    {detail.score > 0 && (
                      <span className="ml-2 text-[#ffc53d]">★ {detail.score}</span>
                    )}
                  </p>
                </div>
                {detail.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {detail.tags.map((tag) => (
                      <span
                        key={tag}
                        className="max-w-30 truncate rounded bg-[#ffe9b41a] px-3 py-1 text-xs text-[#ffe9b4]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div>
                  <h3 className="mb-1.5 text-sm font-semibold">{t('watch.synopsis')}</h3>
                  {descBlock()}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {memberModalNode}
      {loginHintNode}
    </div>
  )
}
