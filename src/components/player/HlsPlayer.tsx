/**
 * 播放器封装：ArtPlayer(UI) + hls.js(解析 m3u8) + 续播/进度回调
 *
 * - Safari 原生 HLS，其余浏览器用 hls.js 挂 MSE
 * - 进入时若进度属于当前集，seek 到上次位置续播
 * - timeupdate 节流回调进度给父组件存储
 * - 组件卸载时销毁实例、补报最后位置
 */
import { useEffect, useRef, useState } from 'react'
import { ArrowsClockwiseIcon, WarningCircleIcon } from '@phosphor-icons/react'
import ArtPlayer from 'artplayer'
import Hls from 'hls.js'
import { PROGRESS_REPORT_INTERVAL, RESUME_MIN_SECONDS } from '@/config'
import i18n from '@/i18n'
import { useI18n } from '@/i18n/useI18n'
import type { WatchProgress } from '@/types'
import { usePlayerStore } from '@/store/player'

// ArtPlayer 默认手机上双击才播放/暂停、单击唤出控制栏；这里对调开关，
// 统一成和 PC 一样的「单击播放/暂停」（全局静态配置，模块加载时设一次）
ArtPlayer.MOBILE_CLICK_PLAY = true
ArtPlayer.MOBILE_DBCLICK_PLAY = false

interface HlsPlayerProps {
  videoId: number
  episodeNumber: number
  episodeTitle: string
  /** m3u8 播放地址 */
  url: string
  /** 上次观看进度，用于续播 */
  progress?: WatchProgress | null
  /** 进度变化回调（父组件负责持久化） */
  onProgress: (position: number, duration: number) => void
  /** 顶部返回按钮点击（layer 注入播放器内部，全屏时也可用） */
  onBack?: () => void
  /** 顶部栏显示的集数文字，如「第 1 集」（不显示剧名，避免与右栏重复） */
  episodeLabel?: string
  /** 本集播放结束后回调（父组件负责切下一集） */
  onEnded?: () => void
}

export function HlsPlayer({
  episodeNumber,
  episodeTitle,
  url,
  progress,
  onProgress,
  onBack,
  episodeLabel,
  onEnded,
}: HlsPlayerProps) {
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const lastReportRef = useRef(0)
  // 致命播放失败 + 重试计数：重试时作为 effect 依赖触发播放器整体重建
  const [playFailed, setPlayFailed] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  // 首次挂载不自动播（尊重浏览器策略/用户主动播放）；之后切集重建时自动续播
  const mountedRef = useRef(false)
  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress
  const onBackRef = useRef(onBack)
  onBackRef.current = onBack
  const onEndedRef = useRef(onEnded)
  onEndedRef.current = onEnded
  const rate = usePlayerStore((s) => s.rate)
  const volume = usePlayerStore((s) => s.volume)

  // 只在切集/换地址/重试时重建播放器
  useEffect(() => {
    if (!containerRef.current || !url) return

    setPlayFailed(false)
    // 首次 effect 执行 = 首次挂载（不自动播）；切集或重试导致依赖变化时 = 自动播
    const autoplay = mountedRef.current
    mountedRef.current = true

    const shouldResume =
      progress?.episodeNumber === episodeNumber &&
      progress.position > RESUME_MIN_SECONDS

    const art = new ArtPlayer({
      container: containerRef.current,
      url,
      volume,
      fullscreen: true,
      // 顶部栏注入到播放器内部（$player 的子节点），原生全屏时依然可见；
      // 返回按钮 + 集数，点击整条触发返回
      layers: [
        {
          name: 'topbar',
          html: `<div class="art-topbar-inner">
            <span class="art-topbar-back" role="button" aria-label="${i18n.t('common.back')}">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M15.41 16.59 10.83 12l4.58-4.59L14 6l-6 6 6 6z"/></svg>
            </span>
            <span class="art-topbar-ep"></span>
          </div>`,
          // 不在整个 layer 上绑 click：layer 宽高铺满播放器，绑整块会导致点选集/下一集都触发返回。
          // 改为只给返回按钮单独绑（见下方 addEventListener）。
        },
      ],
      type: 'customHls',
      customType: {
        customHls: (
          video: HTMLVideoElement,
          playUrl: string,
          instance: ArtPlayer,
        ) => {
          if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = playUrl
            // Safari 原生 HLS：video 层报错即视为播放失败，显示重试覆盖层
            video.addEventListener('error', () => setPlayFailed(true))
          } else if (Hls.isSupported()) {
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: false,
              backBufferLength: 90,
            })
            // 只对致命错误弹失败页；hls.js 可自愈的网络抖动交给其内部恢复
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal) setPlayFailed(true)
            })
            hls.loadSource(playUrl)
            hls.attachMedia(video)
            hlsRef.current = hls
          } else {
            instance.notice.show = i18n.t('watch.hlsUnsupported')
          }
        },
      },
    })

    // 填充 layer 里的集数文字（layer 在构造时创建，这里写入当前值）
    const epEl = containerRef.current.querySelector('.art-topbar-ep')
    if (epEl) epEl.textContent = episodeLabel ?? ''

    // 只给返回按钮绑点击，避免整块 layer 拦截播放器/操作栏的点击。
    // 全屏时返回 = 先退出全屏；非全屏时才真正返回上一页/首页。
    const backEl = containerRef.current.querySelector('.art-topbar-back')
    backEl?.addEventListener('click', () => {
      if (art.fullscreen) {
        art.fullscreen = false
      } else {
        onBackRef.current?.()
      }
    })

    art.on('ready', () => {
      art.playbackRate = rate as 1
      if (shouldResume && progress) {
        videoSeek(art, progress.position)
      }
      // 切集重建时自动播放；首次进入不自动播。art.play() 返回 Promise，
      // 浏览器若拦截自动播放会 reject，catch 掉避免未处理错误（用户点一下即可播）
      if (autoplay) art.play().catch(() => {})
    })

    // ArtPlayer 内部在 play()/pause() 时会往 notice 写 "Play"/"Pause"（左上角文字），
    // 这里在其 emit 的下一拍清空，只屏蔽这两条，不影响"加载失败/重连"等其它提示
    art.on('play', () => {
      art.notice.show = ''
    })
    art.on('pause', () => {
      art.notice.show = ''
    })

    // 本集播完：交给父组件切下一集（付费集弹会员提示、末集不动作，都由父组件 goEpisode 处理）
    art.on('video:ended', () => {
      onEndedRef.current?.()
    })

    art.on('video:timeupdate', () => {
      const now = Date.now()
      if (now - lastReportRef.current < PROGRESS_REPORT_INTERVAL) return
      if (!art.video || art.video.paused) return
      lastReportRef.current = now
      onProgressRef.current(
        Math.floor(art.video.currentTime),
        Math.floor(art.video.duration || 0),
      )
    })

    return () => {
      if (art.video && art.video.currentTime > RESUME_MIN_SECONDS) {
        onProgressRef.current(
          Math.floor(art.video.currentTime),
          Math.floor(art.video.duration || 0),
        )
      }
      hlsRef.current?.destroy()
      hlsRef.current = null
      art.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeNumber, url, retryKey])

  // ArtPlayer 内部层为绝对定位，容器必须有明确高度，否则高度塌陷为 0（有声音无画面）
  // .art-notice 默认 height:auto + 左对齐贴在左上角；覆盖为满高 + 双向居中，
  // 再下移 60px 让提示落在正中状态图标（暂停/加载，半径约 40px）下方，不与图标重叠
  return (
    <div className={`relative h-full w-full ${playFailed ? 'art-failed' : ''}`}>
      <div
        ref={containerRef}
        className="h-full w-full [&_.art-notice]:h-full! [&_.art-notice]:translate-y-15! [&_.art-notice]:items-center! [&_.art-notice]:justify-center! [&_.art-video-player]:touch-none!"
      />
      {playFailed && (
        /* 只在中间提示失败：顶栏返回、底部控制条仍可见可点，不整屏盖死播放器 */
        <div className="pointer-events-none absolute inset-0 z-100 flex items-center justify-center px-6">
          <div className="page-in pointer-events-auto flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl bg-black/80 px-6 py-6 text-center backdrop-blur-sm">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-muted">
              <WarningCircleIcon size={28} aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-ink">{t('watch.playFailed')}</h2>
            <p className="text-sm text-muted">{t('watch.playFailedHint')}</p>
            <button
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-2 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
            >
              <ArrowsClockwiseIcon size={18} weight="bold" aria-hidden="true" />
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function videoSeek(art: ArtPlayer, seconds: number) {
  const target = Math.max(0, seconds - 2)
  if (art.video && Number.isFinite(art.video.duration)) {
    art.currentTime = Math.min(target, art.video.duration)
  }
}
