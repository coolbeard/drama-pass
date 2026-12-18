/**
 * 问题反馈 hook：提交 mutation + 错误码文案。
 * 契约错误码为自由字符串，这里按语义映射常见的几种，其余回退到后端 message。
 */
import { useMutation } from '@tanstack/react-query'
import { feedbackApi } from '@/api/feedback'
import { ApiRequestError } from '@/api/client'

/** 后端错误码 → 用户可读文案（code 未强制枚举，按后端实际返回映射） */
const FEEDBACK_ERROR_TEXT: Record<string, string> = {
  RATE_LIMITED: '提交太频繁，请稍后再试',
  TOO_MANY_REQUESTS: '提交太频繁，请稍后再试',
  FEEDBACK_CHANNEL_NOT_CONFIGURED: '反馈功能暂未开放，请稍后再试',
  FEEDBACK_NOT_CONFIGURED: '反馈功能暂未开放，请稍后再试',
  NOT_CONFIGURED: '反馈功能暂未开放，请稍后再试',
  UNAUTHORIZED: '登录已失效，请重新登录',
}

export function feedbackErrorText(err: unknown): string {
  if (err instanceof ApiRequestError) {
    return FEEDBACK_ERROR_TEXT[err.code] ?? err.message
  }
  return '提交失败，请稍后重试'
}

/** 提交反馈：需登录，页面负责登录态校验 */
export function useSubmitFeedback() {
  return useMutation({
    mutationFn: (payload: Parameters<typeof feedbackApi.submit>[0]) =>
      feedbackApi.submit(payload),
  })
}
