import { useEffect } from 'react'
import i18n from '@/i18n'

const DESC_SELECTOR = 'meta[name="description"]'

/**
 * 设置浏览器标签标题与 description。
 * - title 传入则拼上站点名，空则恢复默认站点标题（跟随当前语言）。
 * - description 传入则覆盖当前值，不传则沿用 index.html 的全站默认。
 * - 组件卸载时还原进入前的标题与描述，避免离开后残留上一页的 meta。
 * - 语言切换时依赖 i18n.language 重跑，标题/描述同步更新。
 */
export function useDocumentMeta(title?: string, description?: string) {
  const lang = i18n.language
  useEffect(() => {
    const siteTitle = i18n.t('site.title')
    const siteDesc = i18n.t('site.desc')
    document.title = title ? `${title} - DramaPass` : siteTitle

    let meta = document.querySelector<HTMLMetaElement>(DESC_SELECTOR)
    // 没有 meta 就建一个（带默认值）作为还原载体
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      meta.content = siteDesc
      document.head.appendChild(meta)
    }
    const prevDesc = meta.content
    if (description) meta.content = description
    else meta.content = siteDesc

    return () => {
      document.title = siteTitle
      meta!.content = prevDesc
    }
  }, [title, description, lang])
}
