/**
 * 手机端个人中心顶部返回栏：返回箭头 + 居中标题，sticky 吸顶并避让刘海。
 * 只在手机显示（PC 的个人中心有左侧菜单和站点 header，不需要）。
 * fallbackTo：无历史可退（直接访问）时的兜底落点，二级页默认回个人中心首页，首页传 '/'。
 */
import { useNavigate } from 'react-router-dom'
import { CaretLeftIcon } from '@phosphor-icons/react'
import { useI18n } from '@/i18n/useI18n'

export function SubPageHeader({ title, fallbackTo = '/dashboard' }: { title: string; fallbackTo?: string }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const back = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate(fallbackTo)
  }

  return (
    <header className="sticky top-0 z-40 -mx-4 -mt-6 mb-4 border-b border-line bg-bg/95 backdrop-blur sm:-mx-6 md:-mx-8 lg:-mx-10 lg:hidden xl:-mx-12 2xl:-mx-16">
      <div className="relative flex min-h-14 items-center pt-[env(safe-area-inset-top)]">
        <button
          onClick={back}
          aria-label={t('common.back')}
          className="absolute left-2 flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-white/10"
        >
          <CaretLeftIcon size={24} aria-hidden="true" />
        </button>
        <h1 className="w-full truncate px-12 text-center text-base font-semibold">{title}</h1>
      </div>
    </header>
  )
}
