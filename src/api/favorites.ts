/**
 * 收藏 API —— 对齐后端 /api/user/favorites（全部需要登录）。
 * 后端没有「单部剧是否已收藏」接口，统一通过收藏列表判定，列表由 React Query 缓存共享。
 * 观看历史仍走本地 localStorage（src/api/progress.ts），与收藏无关。
 */
import { httpClient } from '@/api/client'
import type { VideoItem } from '@/types'

/** 前端收藏项：由后端 FavoriteVideoItem 映射而来，供个人中心列表使用 */
export interface FavoriteItem {
  videoId: number
  title: string
  cover: string
  episodeCount: number
  addedAt: string
}

interface FavoriteListResponse {
  items: Array<VideoItem & { favoritedAt: string }>
  pagination: { page: number; limit: number; total: number }
}

export const favoriteApi = {
  /** 收藏列表（一次拉全量，limit 上限 100） */
  async list(): Promise<FavoriteItem[]> {
    const res: FavoriteListResponse = await httpClient.get('/user/favorites', {
      params: { page: 1, limit: 100 },
    })
    return res.items.map((item) => ({
      videoId: item.id,
      title: item.title,
      cover: item.cover,
      episodeCount: item.episodeCount,
      addedAt: item.favoritedAt,
    }))
  },

  add(videoId: number): Promise<{ videoId: number; favorited: true }> {
    return httpClient.post('/user/favorites', { videoId })
  },

  remove(videoId: number): Promise<{ videoId: number; favorited: false }> {
    return httpClient.delete(`/user/favorites/${videoId}`)
  },
}
