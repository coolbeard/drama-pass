/** 我的追剧清单（基于本地观看进度，Tailwind 原子类） */
import { Link } from 'react-router-dom'
import { useProgressList } from '@/hooks/useDramas'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useI18n } from '@/i18n/useI18n'

export function WatchlistPage() {
  const { t } = useI18n()
  const { data: list, isLoading } = useProgressList()
  useDocumentMeta(t('header.watchlist'))

  const gridClass =
    'grid grid-cols-8 gap-5 max-[1590px]:grid-cols-7 max-[1380px]:grid-cols-6 max-[1180px]:grid-cols-5 max-[1024px]:grid-cols-4 max-[720px]:gap-2 max-[512px]:grid-cols-3'

  if (isLoading) {
    return (
      <div className="page-in mx-auto max-w-300 px-6 py-10">
        <p className="py-12 text-center text-muted">{t('common.loading')}</p>
      </div>
    )
  }

  if (!list?.length) {
    return (
      <div className="page-in mx-auto max-w-300 px-6 py-10">
        <h1 className="mb-2 text-3xl">{t('header.watchlist')}</h1>
        <p className="py-12 text-center text-muted">{t('dashboard.historyEmpty')}</p>
        <Link className="inline-block rounded-lg bg-accent px-5 py-2.5 text-sm text-white transition-colors hover:bg-accent-hover" to="/">
          {t('common.discover')}
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-300 px-6 py-10">
      <h1 className="mb-2 text-3xl">{t('header.watchlist')}</h1>
      <p className="mb-8 text-sm text-muted">{t('watchlist.total', { n: list.length })}</p>
      <div className={gridClass}>
        {list.map((p) => (
          <Link key={p.videoId} to={`/watch/${p.videoId}`} className="group relative mb-1 flex min-w-0 flex-col gap-2.5">
            <div className="relative aspect-3/4 w-full shrink-0 overflow-hidden rounded-lg bg-surface-2">
              {p.cover ? (
                <img className="block h-full w-full object-cover" src={p.cover} alt={p.title} loading="lazy" />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-3 text-center text-sm text-muted">
                  {p.title}
                </div>
              )}
              {/* <span className="absolute left-2 top-2 z-1 rounded bg-black/75 px-2 py-0.5 text-xs text-white">
                看到第 {p.episodeNumber} 集
              </span> */}
            </div>
            <div className="self-stretch px-0.5">
              <h3 className="line-clamp-2 break-all text-sm font-medium leading-normal text-[#cccdd4]">
                {p.title}
              </h3>
              <p className="text-xs text-muted">
                {p.duration > 0
                  ? t('dashboard.progress', { n: p.episodeNumber, pct: Math.round((p.position / p.duration) * 100) })
                  : t('watchlist.continue')}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
