/**
 * 语言页：先把功能区画出来，默认简体中文。
 * 多语言尚未接入，中文为选中态，其余语种置灰标注「即将支持」；
 * 将来接入 i18n 时在此扩展 LANGUAGES 并接上切换逻辑即可。
 */
import { CheckIcon, TranslateIcon } from '@phosphor-icons/react'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'

type Lang = { code: string; label: string; native: string; available: boolean }

const LANGUAGES: Lang[] = [
  { code: 'zh-CN', label: '简体中文', native: 'Chinese (Simplified)', available: true },
  { code: 'zh-TW', label: '繁體中文', native: 'Chinese (Traditional)', available: false },
  { code: 'en', label: 'English', native: 'English', available: false },
  { code: 'ja', label: '日本語', native: 'Japanese', available: false },
  { code: 'ko', label: '한국어', native: 'Korean', available: false },
]

export function LanguagePanel() {
  useDocumentMeta('语言')

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">语言</h1>
      <div className="w-full rounded-2xl border border-line bg-surface p-5 lg:p-7">
        <div className="mb-1 flex items-center gap-2.5">
          <TranslateIcon size={22} className="text-accent" aria-hidden="true" />
          <h2 className="text-lg font-bold">界面语言</h2>
        </div>
        <p className="mb-5 text-xs text-muted">当前界面语言为简体中文，更多语言正在准备中。</p>
        <div className="flex max-w-md flex-col gap-2" role="radiogroup" aria-label="界面语言">
          {LANGUAGES.map((lang) => (
            <div
              key={lang.code}
              role="radio"
              aria-checked={lang.available}
              aria-disabled={!lang.available}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                lang.available ? 'border-accent bg-white/5' : 'border-line opacity-45'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{lang.label}</p>
                <p className="mt-0.5 text-xs text-muted">{lang.native}</p>
              </div>
              {lang.available ? (
                <span className="flex items-center gap-1.5 text-xs font-medium text-accent">
                  <CheckIcon size={16} weight="bold" aria-hidden="true" />
                  当前
                </span>
              ) : (
                <span className="shrink-0 text-xs text-muted">即将支持</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
