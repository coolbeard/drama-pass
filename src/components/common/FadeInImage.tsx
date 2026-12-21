/**
 * 加载完成后淡入的图片：避免"空白 → 硬切出图"的突兀感。
 * 关键点：命中浏览器缓存时图片可能在 React 挂上 onLoad 之前就加载完，
 * 若只靠 onLoad 会永远停在 opacity-0，故挂载/src 变化时主动检查 complete。
 */
import { useEffect, useRef, useState } from 'react'

interface FadeInImageProps {
  src: string | undefined
  alt: string
  className?: string
  loading?: 'lazy' | 'eager'
  onError?: () => void
}

export function FadeInImage({ src, alt, className = '', loading = 'lazy', onError }: FadeInImageProps) {
  const [loaded, setLoaded] = useState(false)
  const ref = useRef<HTMLImageElement>(null)

  useEffect(() => {
    // 复用组件切换剧目时重置；紧接着检查是否已从缓存加载完成（含 SSR 注水前就完成的场景）
    setLoaded(false)
    const img = ref.current
    if (img?.complete && img.naturalWidth > 0) setLoaded(true)
  }, [src])

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      onLoad={() => setLoaded(true)}
      onError={onError}
      className={`${className} transition-opacity duration-500 ease-out motion-reduce:transition-none ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
    />
  )
}
