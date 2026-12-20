/** 组件侧统一入口：useTranslation + 持久化的语言切换 */
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { changeLanguage, type Language } from './index'

export type { Language } from './index'

export function useI18n() {
  const { t, i18n } = useTranslation()
  const language = (i18n.resolvedLanguage ?? i18n.language) as Language
  const setLanguage = useCallback((lang: Language) => changeLanguage(lang), [])
  return { t, language, setLanguage }
}
