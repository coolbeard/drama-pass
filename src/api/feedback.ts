/**
 * 问题反馈接口：对齐后端 POST /api/feedback（契约见 openapi.public.json）
 * 需登录；视频标题、昵称、IP 由服务端补齐，前端只传分类、描述和可选上下文。
 */
import { httpClient } from '@/api/client'
import type { CreateFeedbackPayload, FeedbackResult } from '@/types'

export const feedbackApi = {
  /** 提交一条反馈，成功后返回记录 id 与创建时间 */
  submit: (payload: CreateFeedbackPayload): Promise<FeedbackResult> =>
    httpClient.post('/feedback', payload),
}
