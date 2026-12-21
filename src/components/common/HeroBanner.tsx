/**
 * 横屏广告 banner（仿 shorttv.live 顶部主视觉）—— Tailwind 原子类版
 * 3:1 横图 + 渐变遮罩 + 左下标题 + 白色药丸播放按钮 + 右箭头 + 右下分页点
 * 整张图可点击跳转（Play 只是视觉提示），手机滑动切图时吞掉补发的 click 避免误跳转
 */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CaretLeftIcon, CaretRightIcon, PlayIcon } from '@phosphor-icons/react'
import { useI18n } from '@/i18n/useI18n'
import { FadeInImage } from '@/components/common/FadeInImage'
import type { AdItem } from '@/types'

interface HeroBannerProps {
  items: AdItem[]
  autoPlay?: number
}

/** linkUrl 跳转：站内 /video/xx → 播放页；http(s) → 新窗口；其它站内路径直接用 */
function resolveLink(linkUrl: string | null): { type: 'route' | 'external'; to: string } | null {
  if (!linkUrl) return null
  if (/^https?:\/\//i.test(linkUrl)) return { type: 'external', to: linkUrl }
  const videoMatch = linkUrl.match(/^\/video\/(\d+)/)
  if (videoMatch) return { type: 'route', to: `/watch/${videoMatch[1]}` }
  return { type: 'route', to: linkUrl }
}

export function HeroBanner({ items, autoPlay = 5000 }: HeroBannerProps) {
  const { t } = useI18n()
  const [active, setActive] = useState(0)
  const navigate = useNavigate()

  const go = (dir: number) => setActive((prev) => (prev + dir + items.length) % items.length)

  // 手机端左右滑动切图：记录起点，松手时按水平位移方向切换；垂直滚动不干扰
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
    swiped.current = false
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    // 水平滑动 > 40px 且明显大于垂直位移（避免误判页面上下滚动）
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped.current = true // 这次是滑图，别让随后补发的 click 误触发跳转
      go(dx < 0 ? 1 : -1) // 左滑下一张，右滑上一张
    }
  }

  useEffect(() => {
    if (!autoPlay || items.length < 2) return
    const timer = setInterval(() => go(1), autoPlay)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, items.length])

  if (items.length === 0) return null
  const current = items[active]
  const target = resolveLink(current.linkUrl)

  const open = () => {
    if (swiped.current) return // 刚才是滑动切图，忽略浏览器补发的 click，避免误跳转
    if (!target) return
    if (target.type === 'external') window.open(target.to, '_blank', 'noopener,noreferrer')
    else navigate(target.to)
  }

  // -mt-16 抵消全局 main 的 pt-16，让 banner 从页面最顶端铺满、header 浮在其上
  return (
    <section className="-mt-16 lg:-mt-18" aria-label={t('home.featured')}>
      <div
        className="group/banner relative mx-auto aspect-3/1 w-full max-w-480 overflow-hidden max-md:aspect-video max-sm:aspect-4/3 touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* 幻灯层 */}
        <div className="relative h-full w-full">
          {items.map((ad, i) => (
            <div
              key={ad.id}
              className={`absolute inset-0 h-full w-full transition-all duration-700 ${
                i === active ? 'visible z-1 cursor-pointer opacity-100' : 'invisible opacity-0'
              }`}
              onClick={open}
            >
              <FadeInImage
                className="block h-full w-full object-cover"
                src={ad.mediaUrl ?? undefined}
                alt={ad.title ?? t('home.ad')}
                loading={i === 0 ? 'eager' : 'lazy'}
              />
              <div className="absolute inset-0 z-2">
                {/* 整体暗角：中心亮、四周暗（仿参考站主视觉）。
                    手机端 4:3 比 PC 的 3:1 高得多，同一套暗角会把主体压得过暗，故 max-md 减轻：亮区 28%→45%、边缘 0.68→0.38 */}
                <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_28%,rgba(0,0,0,0.68)_100%)] max-md:bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.38)_100%)]" />
                {/* 左下文字区额外压暗，保证标题与按钮可读（手机端略减，仍足够压住标题） */}
                <span className="absolute inset-0 bg-[linear-gradient(to_top_right,rgba(0,0,0,0.62)_0%,transparent_48%)] max-md:bg-[linear-gradient(to_top_right,rgba(0,0,0,0.5)_0%,transparent_42%)]" />
                {/* 底部渐隐融入页面背景：用从底部中心向上扩散的椭圆径向渐变，
                    边界是弧形而非笔直横线，柔和自然且遮挡更充分。
                    手机 4:3 比 PC 3:1 高，椭圆收窄（120%/60%）以免吃掉过多主体 */}
                <span className="absolute inset-0 bg-[radial-gradient(ellipse_130%_78%_at_50%_125%,var(--color-bg)_0%,rgba(15,17,21,0.85)_30%,rgba(15,17,21,0.4)_58%,transparent_100%)] max-md:bg-[radial-gradient(ellipse_120%_60%_at_50%_118%,var(--color-bg)_0%,rgba(15,17,21,0.88)_32%,rgba(15,17,21,0.42)_55%,transparent_100%)]" />
                <div className="absolute bottom-[8%] left-2 z-3 max-w-[42%] max-md:max-w-[62%] sm:left-4">
                  {ad.title && (
                    <h2 className="mb-5 line-clamp-2 break-all text-[clamp(20px,2.1vw,34px)] font-bold capitalize leading-tight tracking-wide text-white max-md:mb-2.5 max-md:text-lg">
                      {ad.title}
                    </h2>
                  )}
                  <button type="button" className="inline-flex h-14 items-center gap-2 rounded-full bg-white px-9 text-lg font-bold text-[#141516] transition hover:scale-[1.04] hover:bg-[#f0f0f0] max-md:h-10.5 max-md:px-5 max-md:text-sm">
                    <PlayIcon size={18} weight="fill" aria-hidden="true" />
                    {t('home.play')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {items.length > 1 && (
          <>
            {/* 左右切换按钮：宽度 ≥ md 且鼠标设备才渲染；鼠标移到 banner 上才浮现，移走消失；手机端左右滑动切图 */}
            <button className="absolute left-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover/banner:opacity-100 hover:bg-white/20 md:can-hover:flex" onClick={() => go(-1)} aria-label={t('common.prevEpisode')}>
              <CaretLeftIcon size={28} weight="bold" aria-hidden="true" />
            </button>
            <button className="absolute right-4 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover/banner:opacity-100 hover:bg-white/20 md:can-hover:flex" onClick={() => go(1)} aria-label={t('common.nextEpisode')}>
              <CaretRightIcon size={28} weight="bold" aria-hidden="true" />
            </button>
            <div className="absolute bottom-[8%] right-2 z-10 flex gap-2 max-md:bottom-[5%] sm:right-4">
              {items.map((ad, i) => (
                <button
                  key={ad.id}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                    i === active ? 'w-7.5 bg-white' : 'w-2 bg-white/35'
                  }`}
                  onClick={() => setActive(i)}
                  aria-label={t('home.slide', { n: i + 1 })}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
