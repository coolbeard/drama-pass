/** 短剧卡片：默认竖版海报 + 标题；PC hover 放大并展开详情与播放按钮（Tailwind 原子类） */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlayIcon } from '@phosphor-icons/react'
import { useI18n } from '@/i18n/useI18n'
import { FadeInImage } from '@/components/common/FadeInImage'

/** 首页传完整 VideoItem；收藏/历史传本地快照，故这些字段可选 */
export interface DramaCardData {
  id: number
  title: string
  cover: string
  episodeCount?: number
  score?: number
  platform?: string | null
  status?: number
}

/** 碎图占位的备选暗色渐变（按标题 hash 选取，避免大量坏图时全是同一种灰） */
const PLACEHOLDER_GRADIENTS = [
  'from-[#3b2a52] to-[#191320]',
  'from-[#52302a] to-[#201514]',
  'from-[#2a4252] to-[#141a20]',
  'from-[#3d5230] to-[#171f13]',
  'from-[#52422a] to-[#201a13]',
]

/** 占位渐变选取：简单字符串哈希，稳定可复现 */
function gradientOf(title: string): string {
  let h = 0
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) | 0
  return PLACEHOLDER_GRADIENTS[Math.abs(h) % PLACEHOLDER_GRADIENTS.length]
}

interface DramaCardProps {
  video: DramaCardData
  /** 覆盖信息行（hover 浮层与卡片下方），不传则显示「平台 · 集数」 */
  subtitle?: string
}

export function DramaCard({ video, subtitle }: DramaCardProps) {
  const { t } = useI18n()
  const playUrl = `/watch/${video.id}`
  const score = video.score ?? 0
  const [coverBroken, setCoverBroken] = useState(false)
  // 复用组件切换剧目时重置碎图状态
  useEffect(() => setCoverBroken(false), [video.cover])
  const showPlaceholder = coverBroken || !video.cover
  return (
    <article className="group relative mb-1 flex min-w-0 flex-col gap-2.5 rounded-xl origin-top transition-transform duration-400 ease-out can-hover:hover:z-10 can-hover:hover:scale-113">
      <Link to={playUrl} className="relative block aspect-3/4 w-full shrink-0 overflow-hidden rounded-lg bg-surface-2 can-hover:hover:rounded-xl can-hover:hover:shadow-[0_10px_50px_rgba(52,52,52,0.9)]" aria-label={t('common.playDrama', { title: video.title })}>
        {/* 封面 / 碎图占位：占位居中显示标题，PC hover 时让位给浮层 */}
        {showPlaceholder ? (
          <div
            className={`flex h-full w-full items-center justify-center bg-linear-to-br p-3 transition-opacity duration-300 ${gradientOf(video.title)} can-hover:group-hover:opacity-0`}
          >
            <p className="line-clamp-3 break-all text-center text-sm font-semibold leading-[1.4] text-white/85">
              {video.title}
            </p>
          </div>
        ) : (
          <FadeInImage
            className="block h-full w-full object-cover"
            src={video.cover}
            alt={video.title}
            onError={() => setCoverBroken(true)}
          />
        )}
        {score > 0 && (
          <span className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-sm font-semibold text-[#ffc53d]">
            {score.toFixed(1)}
          </span>
        )}
        {/* hover 浮层：默认隐藏，PC hover 时展开 */}
        <div className="absolute inset-0 flex items-end bg-linear-to-b from-transparent from-30% to-[#141516]/95 p-3.5 opacity-0 transition-opacity duration-300 can-hover:group-hover:opacity-100">
          <div className="w-full translate-y-2 transition-transform duration-300 can-hover:group-hover:translate-y-0">
            <h3 className="mb-1.5 line-clamp-2 break-all text-sm font-semibold leading-[1.35] text-white">
              {video.title}
            </h3>
            <div className="mb-2.5 text-xs text-[#b8b9c0]">
              {subtitle ?? (
                <>
                  {video.platform ?? t('common.drama')} · {t('common.episodesNum', { n: video.episodeCount ?? 0 })}
                  {video.status === 1 && <span className="text-accent"> · {t('common.updating')}</span>}
                </>
              )}
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1 text-sm font-bold text-[#141516]">
              <PlayIcon size={14} weight="fill" aria-hidden="true" />
              Play
            </span>
          </div>
        </div>
      </Link>
      <Link to={playUrl} className="self-stretch px-0.5 transition-opacity duration-200 can-hover:group-hover:opacity-0">
        <p className="line-clamp-2 break-all text-sm font-medium leading-normal text-[#cccdd4]">
          {video.title}
        </p>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </Link>
    </article>
  )
}
