/**
 * 问题反馈 hook：提交 mutation + 错误码文案。
 * 契约错误码为自由字符串，这里按语义映射常见的几种，其余回退到后端 message。
 */
import { useMutation } from '@tanstack/react-query'
import { feedbackApi } from '@/api/feedback'
import { ApiRequestError } from '@/api/client'
import i18n from '@/i18n'

/** 后端错误码 → i18n key（code 未强制枚举，按后端实际返回映射） */
const FEEDBACK_ERROR_KEY: Record<string, string> = {
  RATE_LIMITED: 'errors.FEEDBACK_FAST',
  TOO_MANY_REQUESTS: 'errors.FEEDBACK_FAST',
  FEEDBACK_CHANNEL_NOT_CONFIGURED: 'errors.FEEDBACK_CLOSED',
  FEEDBACK_NOT_CONFIGURED: 'errors.FEEDBACK_CLOSED',
  NOT_CONFIGURED: 'errors.FEEDBACK_CLOSED',
  UNAUTHORIZED: 'errors.UNAUTHORIZED',
}

export function feedbackErrorText(err: unknown): string {
  if (err instanceof ApiRequestError) {
    const key = FEEDBACK_ERROR_KEY[err.code]
    return key ? i18n.t(key) : err.message
  }
  return i18n.t('errors.FEEDBACK_FAIL')
}

/** 提交反馈：需登录，页面负责登录态校验 */
export function useSubmitFeedback() {
  return useMutation({
    mutationFn: (payload: Parameters<typeof feedbackApi.submit>[0]) =>
      feedbackApi.submit(payload),
  })
}
