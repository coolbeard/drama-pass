/**
 * 语言页：目前开放简体中文 / English 两种，其余标注「即将支持」。
 * 切换写入 localStorage 并更新 i18next 与 <html lang>（见 i18n/index.ts）。
 */
import { CheckIcon, TranslateIcon } from '@phosphor-icons/react'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { useI18n, type Language } from '@/i18n/useI18n'

type Lang = {
  code: string
  label: string
  native: string
  value?: Language // 无 value 表示尚未支持
}

const LANGUAGES: Lang[] = [
  { code: 'en', label: 'English', native: 'English', value: 'en' },
  { code: 'zh-CN', label: '简体中文', native: 'Chinese (Simplified)', value: 'zh' },
  { code: 'zh-TW', label: '繁體中文', native: 'Chinese (Traditional)' },
  { code: 'ja', label: '日本語', native: 'Japanese' },
  { code: 'ko', label: '한국어', native: 'Korean' },
]

export function LanguagePanel() {
  const { t, language, setLanguage } = useI18n()
  useDocumentMeta(t('language.title'))
  const hint = language === 'zh' ? t('language.hint') : t('language.hintEn')

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">{t('language.title')}</h1>
      <div className="w-full rounded-2xl border border-line bg-surface p-5 lg:p-7">
        <div className="mb-1 flex items-center gap-2.5">
          <TranslateIcon size={22} className="text-accent" aria-hidden="true" />
          <h2 className="text-lg font-bold">{t('language.section')}</h2>
        </div>
        <p className="mb-5 text-xs text-muted">{hint}</p>
        <div className="flex max-w-md flex-col gap-2" role="radiogroup" aria-label={t('language.section')}>
          {LANGUAGES.map((lang) => {
            const available = !!lang.value
            const selected = lang.value === language
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!available}
                onClick={() => lang.value && setLanguage(lang.value)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                  selected
                    ? 'border-accent bg-white/5'
                    : available
                      ? 'border-line hover:bg-white/5'
                      : 'border-line opacity-45'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{lang.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{lang.native}</p>
                </div>
                {selected ? (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-accent">
                    <CheckIcon size={16} weight="bold" aria-hidden="true" />
                    {t('common.current')}
                  </span>
                ) : !available ? (
                  <span className="shrink-0 text-xs text-muted">{t('common.comingSoon')}</span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}
