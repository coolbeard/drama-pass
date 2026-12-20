/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCK?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_TEST_M3U8?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** 站点版本号，由 vite.config.ts 从 package.json 注入 */
declare const __APP_VERSION__: string
