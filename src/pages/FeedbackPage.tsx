/**
 * 问题反馈页：/dashboard/feedback，选类型 + 填描述提交到 POST /api/feedback（需登录）。
 * 类型由前端定义（后端 type 为自由字符串、只作消息前缀）；提交后视频/账号信息由服务端补齐。
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChatCircleTextIcon } from '@phosphor-icons/react'
import { useAuthStore } from '@/store/auth'
import { authEntryPath } from '@/api/token'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useSubmitFeedback, feedbackErrorText } from '@/hooks/useFeedback'
import { Empty } from '@/components/common/Empty'
import { FEEDBACK_TYPES, type FeedbackType } from '@/types'

export function FeedbackPanel() {
  useDocumentMeta('问题反馈')
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [type, setType] = useState<FeedbackType>(FEEDBACK_TYPES[0])
  const [description, setDescription] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const showToast = (msg: string) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const submit = useSubmitFeedback()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const text = description.trim()
    if (!text) {
      showToast('请填写问题描述')
      return
    }
    try {
      await submit.mutateAsync({
        type,
        description: text,
        // 带上浏览器与系统信息，便于排查；契约上限 100 字符
        systemInfo: navigator.userAgent.slice(0, 100),
      })
      setDescription('')
      showToast('提交成功，感谢你的反馈')
    } catch (err) {
      showToast(feedbackErrorText(err))
    }
  }

  const inputClass =
    'w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-accent'

  if (!isAuthenticated) {
    return (
      <>
        <h1 className="mb-5 hidden text-2xl font-bold lg:block">问题反馈</h1>
        <Empty
          icon={<ChatCircleTextIcon size={44} weight="regular" aria-hidden="true" />}
          text="登录后即可提交反馈"
          actionText="去登录"
          actionTo={authEntryPath()}
          actionState={{ from: '/dashboard/feedback' }}
        />
      </>
    )
  }

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">问题反馈</h1>
      <form
        onSubmit={handleSubmit}
        className="w-full rounded-2xl border border-line bg-surface p-5 lg:p-7"
      >
        <p className="text-sm font-medium">反馈类型</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FEEDBACK_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                type === t
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line text-muted hover:bg-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <label htmlFor="feedback-desc" className="mt-6 block text-sm font-medium">
          问题描述 <span className="text-accent">*</span>
        </label>
        <textarea
          id="feedback-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={300}
          rows={5}
          placeholder="请描述遇到的问题或建议，最多 300 字"
          className={`${inputClass} mt-3 max-w-md resize-none leading-relaxed`}
        />
        <p className="mt-1.5 max-w-md text-right text-xs text-muted">{description.length}/300</p>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          提交后反馈将发送至后台，视频信息与账号由系统自动附带，无需填写。
        </p>

        <button
          type="submit"
          disabled={submit.isPending}
          className="mt-6 w-full max-w-md rounded-full bg-accent py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {submit.isPending ? '提交中...' : '提交反馈'}
        </button>
      </form>

      {toast && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 z-100 -translate-x-1/2 rounded-lg bg-black/85 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  )
}
