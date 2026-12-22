/**
 * 广告归因上下文：落地页抓 ttclid + 读平台 cookie，生成回传请求头。
 * 后端在下单时读这些头落库，支付回调时拼进 CAPI / Events API 做归因。
 *
 * 分工：
 * - _fbc / _fbp / _ttp 由像素基础代码写入 cookie，这里只读取；取不到就是没有
 *   （广告拦截插件下常见），允许为空，不报错。
 * - ttclid 只出现在落地页 URL 上，ttq 不会把它写进 cookie，必须自己抓并存时间戳。
 * - fbc 自带点击时间戳，是否过归因窗口由 Meta 自己判断，前端不处理。
 * - 裸 ttclid 由前端按 7 天窗口判断，过期不再带。
 */
const TTCLID_KEY = 'dramapass:ttclid'
const TTCLID_TTL = 7 * 24 * 60 * 60 * 1000

interface TtclidRecord {
  id: string
  ts: number
}

/** 读一个 cookie 值；不存在返回 undefined */
function readCookie(name: string): string | undefined {
  const prefix = `${name}=`
  const item = document.cookie.split('; ').find((c) => c.startsWith(prefix))
  return item?.slice(prefix.length)
}

/**
 * 应用启动时抓一次落地 URL 上的 ttclid，连同时间戳存下来。
 * SPA 内部跳转不会带这个参数，所以没有参数时保留上一次的值（不清除），
 * 有新的则覆盖——多次点击广告时以最近一次为准。
 */
export function captureTtclid(): void {
  try {
    const id = new URLSearchParams(window.location.search).get('ttclid')?.trim()
    if (!id) return
    const record: TtclidRecord = { id, ts: Date.now() }
    localStorage.setItem(TTCLID_KEY, JSON.stringify(record))
  } catch {
    // 隐私模式 / 存储被禁用：忽略，归因头退化为不带 ttclid
  }
}

/** 读未过期的 ttclid；过期则清掉并返回 undefined */
function readFreshTtclid(): string | undefined {
  try {
    const raw = localStorage.getItem(TTCLID_KEY)
    if (!raw) return undefined
    const record = JSON.parse(raw) as TtclidRecord
    if (!record?.id || typeof record.ts !== 'number') return undefined
    if (Date.now() - record.ts > TTCLID_TTL) {
      localStorage.removeItem(TTCLID_KEY)
      return undefined
    }
    return record.id
  } catch {
    return undefined
  }
}

/** 生成归因请求头：有值才带，空值整个字段不出现（不传空字符串） */
export function attributionHeaders(): Record<string, string> {
  const headers: Record<string, string> = {}
  const fbc = readCookie('_fbc')
  const fbp = readCookie('_fbp')
  const ttp = readCookie('_ttp')
  const ttclid = readFreshTtclid()
  if (fbc) headers['X-Fbc'] = fbc
  if (fbp) headers['X-Fbp'] = fbp
  if (ttclid) headers['X-Ttclid'] = ttclid
  if (ttp) headers['X-Ttp'] = ttp
  return headers
}
