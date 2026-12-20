/**
 * 统计请求头：设备 ID + 平台 + 语言 + 网络 + 版本。
 * 后端据此自动记录访问/播放，前端不调用任何上报接口。
 * 原则：能拿到准确值就传，拿不到整条不传，不编造。
 */
const DEVICE_ID_KEY = 'mini_reel_device_id'
let memoryDeviceId: string | null = null

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // 非 HTTPS 下 randomUUID 不可用，退化为时间戳 + 随机数
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

/** 浏览器本地持久化的设备 ID；隐私模式或存储被禁用时退化为仅本次会话有效 */
export function getDeviceId(): string {
  if (memoryDeviceId) return memoryDeviceId
  try {
    const cached = localStorage.getItem(DEVICE_ID_KEY)
    if (cached) return (memoryDeviceId = cached)
    const id = createId()
    localStorage.setItem(DEVICE_ID_KEY, id)
    return (memoryDeviceId = id)
  } catch {
    return (memoryDeviceId = createId())
  }
}

/** 以主指针类型判断平台：触屏笔记本主指针是鼠标，不会被误判成移动端；iPad 桌面 UA 仍识别为 coarse */
const isMobile = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

/** 合并到每次请求的 axios 配置 */
export function trackingHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Device-Id': getDeviceId(),
    'X-Platform': isMobile() ? 'web_mobile' : 'web_pc',
  }
  if (navigator.language) headers['X-Locale'] = navigator.language
  // X-Network 传接入类型（wifi/cellular/ethernet），与 App 口径一致。
  // Safari/Firefox 无此 API、桌面 Chrome 可能返回 unknown，取不到就不传；不用 effectiveType（网速等级）兜底。
  const connection = (navigator as Navigator & { connection?: { type?: string } }).connection
  const network = connection?.type && connection.type !== 'unknown' ? connection.type : undefined
  if (network) headers['X-Network'] = String(network)
  headers['X-App-Version'] = __APP_VERSION__
  return headers
}
