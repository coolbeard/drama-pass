/** 全局配置 */

export const config = {
  /** 后端基础地址：开发期走 vite 代理 /api -> localhost:8787 */
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
} as const

/** 进度保存节流间隔（毫秒），避免频繁写 localStorage */
export const PROGRESS_REPORT_INTERVAL = 5_000

/** 续播判定：进度小于该秒数视为从头播放 */
export const RESUME_MIN_SECONDS = 5
