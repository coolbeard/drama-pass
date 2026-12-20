/**
 * i18n 初始化：目前支持 zh / en 两种语言，架构上可继续加语言包。
 * 语言优先级：localStorage 持久化选择 > 浏览器 navigator.language > 默认 zh。
 * 非 zh 的浏览器语言（含未来要加的其它语种）先落到 en，后续加包即可平滑扩展。
 */
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { zh } from './locales/zh'
import { en } from './locales/en'

export type Language = 'zh' | 'en'

const LANG_KEY = 'dramapass:lang'

export const SUPPORTED_LANGUAGES: Language[] = ['zh', 'en']

/** 读取已保存的语言；无保存时按浏览器语言推断 */
export function detectLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'zh' || saved === 'en') return saved
  } catch {
    // localStorage 不可用（隐私模式）时走浏览器推断
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : ''
  return nav.startsWith('zh') ? 'zh' : 'en'
}

/** 同步 <html lang>：利于 SEO 与浏览器翻译提示 */
function syncHtmlLang(lang: Language) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  // 非中文的浏览器语言（如 ja）回退到 en，避免硬回退到 zh 给出错误语言
  nonExplicitSupportedLngs: true,
  load: 'languageOnly',
})

syncHtmlLang(i18n.language as Language)

/** 切换语言：写 localStorage、更新 i18next、同步 html lang */
export function changeLanguage(lang: Language) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // 存储不可用时仍能切换本次会话
  }
  void i18n.changeLanguage(lang)
  syncHtmlLang(lang)
}

export default i18n
