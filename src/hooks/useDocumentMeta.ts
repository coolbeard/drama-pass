import { useEffect } from 'react'

const SITE_TITLE = 'DramaPass · 追剧'
const SITE_DESC = 'DramaPass 在线追剧，海量热门短剧免费观看，最新剧集持续更新。'
const DESC_SELECTOR = 'meta[name="description"]'

/**
 * 设置浏览器标签标题与 description。
 * - title 传入则拼上站点名，空则恢复默认站点标题。
 * - description 传入则覆盖当前值，不传则沿用 index.html 的全站默认。
 * - 组件卸载时还原进入前的标题与描述，避免离开后残留上一页的 meta。
 */
export function useDocumentMeta(title?: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} - DramaPass` : SITE_TITLE

    let meta = document.querySelector<HTMLMetaElement>(DESC_SELECTOR)
    // 没有 meta 就建一个（带默认值）作为还原载体
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      meta.content = SITE_DESC
      document.head.appendChild(meta)
    }
    const prevDesc = meta.content
    if (description) meta.content = description

    return () => {
      document.title = SITE_TITLE
      meta!.content = prevDesc
    }
  }, [title, description])
}
