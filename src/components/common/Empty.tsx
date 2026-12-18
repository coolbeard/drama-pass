import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** 通用空状态：图标 + 文案 + 可选行动按钮 */
export function Empty({
  icon,
  text,
  actionText = '去发现',
  actionTo = '/',
  actionState,
}: {
  icon: ReactNode
  text: string
  actionText?: string
  actionTo?: string
  actionState?: { from: string }
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line py-20 text-center">
      <span className="text-muted/60">{icon}</span>
      <p className="mt-4 text-sm text-muted">{text}</p>
      <Link
        to={actionTo}
        state={actionState}
        className="mt-4 rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
      >
        {actionText}
      </Link>
    </div>
  )
}
