/** 首页：横屏广告 banner + 搜索结果 + 后端编排楼层 + 最近更新（真实后端数据，Tailwind 原子类） */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { DramaCard } from '@/components/common/DramaCard'
import { HeroBanner } from '@/components/common/HeroBanner'
import { useHomeFeed, useLatest, useSearch } from '@/hooks/useDramas'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useI18n } from '@/i18n/useI18n'
import type { VideoItem } from '@/types'

/**
 * 首页楼层：单行横向滚动，主流站式交互——
 * PC 点左右圆形按钮翻页；手机直接左右拖动（原生滚动，无滚动条）。
 */
function FloorRow({ title, items }: { title: string; items: VideoItem[] }) {
  const { t } = useI18n()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  // 按钮显隐跟随滚动位置：能往左/右滚才显示对应按钮
  const updateArrows = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 0)
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 1)
  }, [])

  useEffect(() => {
    updateArrows()
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', updateArrows, { passive: true })
    window.addEventListener('resize', updateArrows)
    return () => {
      el.removeEventListener('scroll', updateArrows)
      window.removeEventListener('resize', updateArrows)
    }
  }, [updateArrows, items.length])

  if (items.length === 0) return null

  // 翻一页：移动「可见整卡数」张卡（步长 = 卡宽 + 间距），配合 snap 停位精确对齐
  const scrollByPage = (dir: 1 | -1) => {
    const el = scrollRef.current
    if (!el) return
    const children = el.children
    const step =
      children.length > 1
        ? (children[1] as HTMLElement).offsetLeft - (children[0] as HTMLElement).offsetLeft
        : el.clientWidth
    const visible = Math.max(1, Math.floor(el.clientWidth / step))
    el.scrollBy({ left: dir * visible * step, behavior: 'smooth' })
  }

  return (
    <section className="mb-11">
      <h2 className="mb-5 mt-2 text-[clamp(20px,1.8vw,26px)] font-bold leading-tight text-white">
        {title}
      </h2>
      {/* 行全宽出血：左右拉到屏幕边（标题仍缩进），主流站的楼层都是通栏的 */}
      <div className="group/floor relative -mx-2 sm:-mx-4">
        {/* pt-10/pb-16 留 hover 放大与阴影的溢出空间（卡片 origin-top 向下生长 + 50px blur 阴影，
            overflow 容器会裁剪，空间不足会切出硬边），负 margin 抵消，楼层间距不变。
            手机：overflow-x-auto + snap，原生拖动且松手吸附整卡；
            PC（鼠标设备）：overflow-x-hidden —— 不可滚轮滚动的容器会被浏览器跳过、直接滚页面，
            通栏行不再吞掉垂直滚轮（原生丝滑滚动），横向移动只靠翻页按钮（scrollLeft 对 hidden 仍可编程） */}
        <div
          ref={scrollRef}
          className="scrollbar-hide overscroll-x-contain -mb-16 -mt-10 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-16 pl-2 pt-10 scroll-smooth scroll-pl-2 sm:gap-4 sm:pl-4 sm:scroll-pl-4 can-hover:snap-none can-hover:overflow-x-hidden"
        >
          {items.map((video) => (
            <div
              key={video.id}
              /* 卡宽按可视宽度自适应：每屏 = N 张整卡 + 半张预告，间距计入公式（手机 gap-2=0.5rem、
                  sm+ gap-4=1rem），露出比例永远自然（任何视口不会出现窄缝）；楼层与网格节奏各自适配间隙 */
              className="w-[calc((100%-1.25rem)/2.5)] shrink-0 snap-start sm:w-[calc((100%-3.5rem)/3.5)] md:w-[calc((100%-4.5rem)/4.5)] lg:w-[calc((100%-5.5rem)/5.5)] xl:w-[calc((100%-6.5rem)/6.5)] 2xl:w-[calc((100%-7.5rem)/7.5)]"
            >
              <DramaCard video={video} />
            </div>
          ))}
        </div>

        {/* PC 出血区边缘渐隐：只在对应方向还有被截断内容时才显示（canLeft/canRight）。
            纯横向渐变（from-bg → transparent），不做纵向截断；
            top-10/bottom-16 与滚动容器的 pt-10/pb-16 对应，只覆盖卡片区（不含上下溢出空间），
            避免阴影顶到楼层标题；宽度与下方点击拦截层同源（半张预告卡宽的 calc 公式）；
            按钮在 z-20 拦截层内，不受渐隐影响。手机端不渲染 */}
        {canLeft && (
          <div className="pointer-events-none absolute bottom-16 left-0 top-10 z-10 hidden w-[calc((100%-1.25rem)/5)] bg-linear-to-r from-bg to-transparent sm:w-[calc((100%-3.5rem)/7)] md:w-[calc((100%-4.5rem)/9)] lg:w-[calc((100%-5.5rem)/11)] xl:w-[calc((100%-6.5rem)/13)] 2xl:w-[calc((100%-7.5rem)/15)] md:can-hover:block" />
        )}
        {canRight && (
          <div className="pointer-events-none absolute bottom-16 right-0 top-10 z-10 hidden w-[calc((100%-1.25rem)/5)] bg-linear-to-l from-bg to-transparent sm:w-[calc((100%-3.5rem)/7)] md:w-[calc((100%-4.5rem)/9)] lg:w-[calc((100%-5.5rem)/11)] xl:w-[calc((100%-6.5rem)/13)] 2xl:w-[calc((100%-7.5rem)/15)] md:can-hover:block" />
        )}

        {/* 出血区点击拦截层：高度与父容器一致（不写死），覆盖左右露出的预告卡（宽度公式与卡片同源）。
            点击拦截层内非按钮区域不进详情也不翻页（防误点）；只有圆形翻页按钮本身可点击翻页。
            按钮 hover 高亮只在鼠标真正悬停到按钮上时生效（hover:bg-white/20，非整个区域）。
            按钮随鼠标移到这一行浮现、移走消失；手机/窄窗口不渲染 */}
        {canLeft && (
          <div
            className="absolute bottom-16 left-0 top-10 z-20 hidden w-[calc((100%-1.25rem)/5)] sm:w-[calc((100%-3.5rem)/7)] md:w-[calc((100%-4.5rem)/9)] lg:w-[calc((100%-5.5rem)/11)] xl:w-[calc((100%-6.5rem)/13)] 2xl:w-[calc((100%-7.5rem)/15)] md:can-hover:block"
            onClickCapture={(e) => {
              if (!(e.target as HTMLElement).closest('button')) e.stopPropagation()
            }}
          >
            <button
              onClick={() => scrollByPage(-1)}
              aria-label={t('home.pageLeft')}
              className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover/floor:opacity-100 hover:bg-white/20"
            >
              <CaretLeftIcon size={28} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}
        {canRight && (
          <div
            className="absolute bottom-16 right-0 top-10 z-20 hidden w-[calc((100%-1.25rem)/5)] sm:w-[calc((100%-3.5rem)/7)] md:w-[calc((100%-4.5rem)/9)] lg:w-[calc((100%-5.5rem)/11)] xl:w-[calc((100%-6.5rem)/13)] 2xl:w-[calc((100%-7.5rem)/15)] md:can-hover:block"
            onClickCapture={(e) => {
              if (!(e.target as HTMLElement).closest('button')) e.stopPropagation()
            }}
          >
            <button
              onClick={() => scrollByPage(1)}
              aria-label={t('home.pageRight')}
              className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover/floor:opacity-100 hover:bg-white/20"
            >
              <CaretRightIcon size={28} weight="bold" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export function HomePage() {
  const { t } = useI18n()
  const [searchParams] = useSearchParams()
  const keyword = searchParams.get('q') ?? ''
  const searchingNow = keyword.trim().length > 0
  useDocumentMeta(searchingNow ? t('home.searchResults', { keyword }) : undefined)

  const { data: feed, isLoading } = useHomeFeed()
  const { data: searchResult, isFetching: searching } = useSearch(keyword)
  const {
    data: latest,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLatest()

  // 点过一次「加载更多」后进入自动模式：底部哨兵进入视口就继续拉下一页。
  // 只在本次首页会话内生效（离开/刷新即重置），不会永久改变加载方式。
  const [autoLoad, setAutoLoad] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!autoLoad || !hasNextPage) return
    const el = loadMoreRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { rootMargin: '400px' }, // 提前触发，滚到底前就加载好，避免卡顿
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [autoLoad, hasNextPage, isFetchingNextPage, fetchNextPage])

  const handleFirstLoad = () => {
    setAutoLoad(true)
    if (!isFetchingNextPage) void fetchNextPage()
  }

  // 网格：8 列起，按参考站断点逐级降到 3 列
  const gridClass =
    'grid grid-cols-8 gap-5 max-[1590px]:grid-cols-7 max-[1380px]:grid-cols-6 max-[1180px]:grid-cols-5 max-[1024px]:grid-cols-4 max-[720px]:gap-2 max-[512px]:grid-cols-3'

  return (
    <div className="page-in pb-20">
      {!searchingNow &&
        (isLoading || !feed ? (
          // banner 骨架：尺寸与真实 banner 对齐，加载完不跳动
          <div className="-mt-16 lg:-mt-18" aria-hidden="true">
            <div className="mx-auto aspect-3/1 w-full max-w-480 animate-pulse bg-surface-2 max-md:aspect-video max-sm:aspect-4/3" />
          </div>
        ) : (
          <HeroBanner items={feed.banners} />
        ))}

      <div className="mx-auto max-w-480 px-2 pt-3 sm:px-4">
        {searchingNow ? (
          <>
            <h2 className="mb-5 mt-2 text-[clamp(20px,1.8vw,26px)] font-bold leading-tight text-white">
              {t('home.searchResults', { keyword })}
            </h2>
            {searching ? (
              <p className="py-12 text-center text-muted">{t('home.searching')}</p>
            ) : searchResult?.items.length ? (
              <div className={gridClass}>
                {searchResult.items.map((video) => (
                  <DramaCard key={video.id} video={video} />
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-muted">{t('home.noResults')}</p>
            )}
          </>
        ) : isLoading || !feed ? (
          // 楼层骨架：标题条 + 卡片网格轮廓，尺寸对齐真实楼层，避免加载完跳动
          <div aria-hidden="true">
            {[0, 1].map((row) => (
              <section key={row} className="mb-11">
                <div className="mb-5 mt-2 h-6 w-32 rounded bg-surface-2" />
                <div className={gridClass}>
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="aspect-3/4 rounded-lg bg-surface-2" />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <>
            {feed.sections.map((section, idx) => (
              <FloorRow
                key={`${section.kind}-${section.title}-${idx}`}
                title={section.title}
                items={section.items}
              />
            ))}

            {/* 最近更新：默认分页列表 + 加载更多 */}
            <section className="mb-11">
              <h2 className="mb-5 mt-2 text-[clamp(20px,1.8vw,26px)] font-bold leading-tight text-white">
                {t('home.recentUpdate')}
              </h2>
              <div className={gridClass}>
                {latest?.pages
                  .flatMap((page) => page.items)
                  .map((video) => (
                    <DramaCard key={video.id} video={video} />
                  ))}
              </div>
              {hasNextPage ? (
                autoLoad ? (
                  // 自动模式：哨兵进入视口即触发下一页，这里只显示加载态
                  <div ref={loadMoreRef} className="flex h-14 items-center justify-center">
                    {isFetchingNextPage && (
                      <p className="text-sm text-muted">{t('home.autoLoading')}</p>
                    )}
                  </div>
                ) : (
                  <div className="mt-8 flex justify-center">
                    <button
                      onClick={handleFirstLoad}
                      disabled={isFetchingNextPage}
                      className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-2.5 text-sm text-white transition-colors hover:border-white/50 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isFetchingNextPage ? t('common.loading') : t('common.loadMore')}
                      <CaretDownIcon size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                )
              ) : (
                <p className="mt-8 text-center text-sm text-muted">{t('common.end')}</p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  )
}
