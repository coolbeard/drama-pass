/**
 * 手机端二级页通用顶部返回栏：返回箭头 + 居中标题，sticky 吸顶并避让刘海。
 * 只在手机显示（PC 的个人中心有左侧菜单和站点 header，不需要）。
 */
import { useNavigate } from 'react-router-dom'
import { CaretLeftIcon } from '@phosphor-icons/react'

export function SubPageHeader({ title }: { title: string }) {
  const navigate = useNavigate()
  const back = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate('/dashboard')
  }

  return (
    <header className="sticky top-0 z-40 -mx-[5vw] -mt-6 mb-4 border-b border-line bg-bg/95 backdrop-blur lg:hidden">
      <div className="relative flex min-h-14 items-center pt-[env(safe-area-inset-top)]">
        <button
          onClick={back}
          aria-label="返回"
          className="absolute left-[5vw] flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-white/10"
        >
          <CaretLeftIcon size={24} aria-hidden="true" />
        </button>
        <h1 className="w-full truncate px-12 text-center text-base font-semibold">{title}</h1>
      </div>
    </header>
  )
}
