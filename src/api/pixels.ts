/**
 * Web 像素：按后端 /api/config 返回的 adPixels 动态加载 Meta / TikTok 基础代码。
 * 后台关掉某个平台即不再返回对应项，刷新后自动停，无需前端发版。
 *
 * PageView 依赖两家默认自动跟踪，不手动补发：
 * - Meta fbq 默认 hook history.pushState，路由切换自动上报（disablePushState 默认为假，
 *   正说明它在自动跟）。
 * - TikTok 官方文档明确 SPA 内 URL 变化自动上报，无需额外设置。
 * 手动补发 = 自动一次 + 手动一次，PageView 翻倍。
 *
 * 边界（什么情况才需要手动补 PageView，本项目均不涉及）：
 * - 自动跟踪走 History API；hash 路由（#/xxx）或只调 replaceState 时不触发。
 * - 「切页面」若只是弹层、URL 没变，本来就不该算 PageView，不属于漏报。
 * 本项目用 createBrowserRouter（history 模式），在自动跟踪覆盖范围内。
 *
 * Purchase 前端不发：支付成功由后端在回调里走 CAPI / Events API 上报，
 * 前端若也发，两边 event_id 无法对齐，平台去不了重，会算两次。
 */
import { dramaApi } from '@/api/drama'
import { captureTtclid } from '@/api/attribution'
import type { AdPixel } from '@/types'

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
    ttq?: {
      track?: (...args: unknown[]) => void
      load?: (...args: unknown[]) => void
      page?: (...args: unknown[]) => void
    }
  }
}

export type TrackEventName = 'ViewContent' | 'InitiateCheckout' | 'CompleteRegistration'

export interface TrackParams {
  contentIds?: Array<string | number>
  contentType?: string
  contentName?: string
  value?: number
  currency?: string
}

let initialized = false

/** pixelId 来自后端配置，注入内联脚本前校验，避免拼进任意代码 */
const isSafeId = (id: string) => /^[A-Za-z0-9_-]{1,64}$/.test(id)

function injectInlineScript(code: string): void {
  const script = document.createElement('script')
  script.textContent = code
  document.head.appendChild(script)
}

function loadMetaPixel(pixelId: string): void {
  // 官方基础代码：先装 fbq stub（调用入队），再异步加载 fbevents.js 后 flush。
  // init + 首屏 PageView 是基础代码自带的一次，路由切换由 SDK 自动跟，不在这里补。
  injectInlineScript(
    `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?` +
      `n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;` +
      `n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;` +
      `t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}` +
      `(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');` +
      `fbq('init','${pixelId}');fbq('track','PageView');`,
  )
}

function loadTikTokPixel(pixelId: string): void {
  // 官方新版基础代码（events.js）：ttq 是数组队列，methods + setAndDefer 给每个方法装 stub，
  // events.js 加载后 flush。首屏 page() 是官方自带的一次，SPA 路由切换由 SDK 自动跟，不在这里补。
  // 除 pixelId 动态化外保持官方原样，避免 SDK 升级导致行为差异；
  // 新版还带 consent 方法（holdConsent/revokeConsent/grantConsent），以后做 EU/UK 同意可直接使用。
  injectInlineScript(
    `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];` +
      `ttq.methods=["page","track","identify","instances","debug","on","off","once",` +
      `"ready","alias","group","enableCookie","disableCookie","holdConsent",` +
      `"revokeConsent","grantConsent"],` +
      `ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};` +
      `for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);` +
      `ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)` +
      `ttq.setAndDefer(e,ttq.methods[n]);return e},` +
      `ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;` +
      `ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,` +
      `ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");` +
      `n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;` +
      `e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};` +
      `ttq.load('${pixelId}');ttq.page();}(window,document,'ttq');`,
  )
}

/** 应用启动调用一次：抓落地点击 ID + 按配置加载像素。失败静默，不影响主流程。 */
export async function initPixels(): Promise<void> {
  if (initialized) return
  initialized = true
  captureTtclid()
  try {
    const config = await dramaApi.getConfig()
    const pixels: AdPixel[] = Array.isArray(config.adPixels) ? config.adPixels : []
    for (const pixel of pixels) {
      if (!pixel?.pixelId || !isSafeId(pixel.pixelId)) continue
      if (pixel.platform === 'meta') loadMetaPixel(pixel.pixelId)
      else if (pixel.platform === 'tiktok') loadTikTokPixel(pixel.pixelId)
    }
  } catch {
    // 配置拉取失败：不加载任何像素，静默降级
  }
}

/**
 * 手动埋转化事件：ViewContent / InitiateCheckout / CompleteRegistration。
 * 这几类默认不发，必须业务代码在触发点调用。Purchase 不在此列（后端发）。
 */
export function trackEvent(name: TrackEventName, params: TrackParams = {}): void {
  const ids = params.contentIds?.map(String)
  if (window.fbq) {
    const metaParams: Record<string, unknown> = {}
    if (ids?.length) {
      metaParams.content_ids = ids
      metaParams.content_type = params.contentType ?? 'product'
    }
    if (params.contentName) metaParams.content_name = params.contentName
    if (params.value !== undefined) metaParams.value = params.value
    if (params.currency) metaParams.currency = params.currency
    window.fbq('track', name, metaParams)
  }
  if (window.ttq?.track) {
    const ttParams: Record<string, unknown> = {}
    if (ids?.length) {
      ttParams.content_id = ids[0]
      ttParams.content_type = params.contentType ?? 'product'
    }
    if (params.contentName) ttParams.content_name = params.contentName
    if (params.value !== undefined) ttParams.value = params.value
    if (params.currency) ttParams.currency = params.currency
    window.ttq.track(name, ttParams)
  }
}
