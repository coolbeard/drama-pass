/**
 * 数据 hooks：TanStack Query 管理服务端状态
 */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { dramaApi } from '@/api/drama'
import { favoriteApi, type FavoriteItem } from '@/api/favorites'
import { progressStore } from '@/api/progress'
import { useAuthStore } from '@/store/auth'
import type { VideoQuery, WatchProgress } from '@/types'

export const queryKeys = {
  homeFeed: ['home-feed'] as const,
  videos: (query: VideoQuery) => ['videos', query] as const,
  latest: ['latest'] as const,
  detail: (id: number) => ['video', id] as const,
  search: (keyword: string) => ['search', keyword] as const,
  progress: (videoId: number) => ['progress', videoId] as const,
  progressList: ['progress-list'] as const,
  favorites: ['favorites'] as const,
}

export function useHomeFeed() {
  return useQuery({
    queryKey: queryKeys.homeFeed,
    queryFn: () => dramaApi.getHomeFeed(),
  })
}

export function useVideos(query: VideoQuery) {
  return useQuery({
    queryKey: queryKeys.videos(query),
    queryFn: () => dramaApi.getVideos(query),
  })
}

/** 最近更新：分页列表 + 加载更多 */
export function useLatest(pageSize = 24) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.latest, pageSize] as const,
    queryFn: ({ pageParam }) => dramaApi.getVideos({ page: pageParam, limit: pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.hasMore ? allPages.length + 1 : undefined,
  })
}

export function useVideoDetail(id: number) {
  return useQuery({
    queryKey: queryKeys.detail(id),
    queryFn: () => dramaApi.getDetail(id),
    enabled: Number.isFinite(id) && id > 0,
  })
}

export function useSearch(keyword: string) {
  return useQuery({
    queryKey: queryKeys.search(keyword),
    queryFn: () => dramaApi.getVideos({ page: 1, limit: 30, keyword }),
    enabled: keyword.trim().length > 0,
  })
}

/** 读取本地观看进度 */
export function useProgress(videoId: number) {
  return useQuery({
    queryKey: queryKeys.progress(videoId),
    queryFn: () => progressStore.get(videoId),
    enabled: Number.isFinite(videoId) && videoId > 0,
  })
}

/** 所有有进度的剧（追剧清单） */
export function useProgressList() {
  return useQuery({
    queryKey: queryKeys.progressList,
    queryFn: () => progressStore.list(),
  })
}

type SaveProgressInput = Omit<
  WatchProgress,
  'videoId' | 'updatedAt' | 'title' | 'cover'
> & { title?: string; cover?: string }

/** 保存进度：成功后刷新该进度与清单 */
export function useSaveProgress(videoId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ title = '', cover = '', ...p }: SaveProgressInput) => {
      progressStore.save(videoId, p, { title, cover })
      return Promise.resolve()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.progress(videoId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.progressList })
    },
  })
}

/** 收藏列表（后端，按收藏时间倒序）；未登录不请求 */
export function useFavorites() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: () => favoriteApi.list(),
    enabled: isAuthenticated,
  })
}

/** 是否已收藏某部剧：从共享的收藏列表派生，避免 N+1 请求 */
export function useIsFavorite(videoId: number) {
  const { data: favorites } = useFavorites()
  const has = favorites?.some((f) => f.videoId === videoId) ?? false
  // 保持与 useQuery 相同的 { data } 形状，调用方无需改动
  return { data: has }
}

interface ToggleFavoriteInput {
  videoId: number
  title: string
  cover: string
  episodeCount: number
  /** 点击「前」是否已收藏，由调用方传入；不能在 mutationFn 里读缓存，因为 onMutate 已先一步乐观改过它 */
  favorited: boolean
}

/** 收藏 / 取消收藏（后端）；乐观更新，失败回滚 */
export function useToggleFavorite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ videoId, favorited }: ToggleFavoriteInput) => {
      if (favorited) {
        await favoriteApi.remove(videoId)
        return false
      }
      await favoriteApi.add(videoId)
      return true
    },
    // 切到「已收藏」立即把快照插入列表顶部，让按钮和列表即时响应
    onMutate: async ({ videoId, title, cover, episodeCount, favorited }: ToggleFavoriteInput) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.favorites })
      const previous = queryClient.getQueryData<FavoriteItem[]>(queryKeys.favorites)
      queryClient.setQueryData<FavoriteItem[]>(queryKeys.favorites, (old = []) => {
        if (favorited) {
          return old.filter((f) => f.videoId !== videoId)
        }
        return [
          { videoId, title, cover, episodeCount, addedAt: new Date().toISOString() },
          ...old,
        ]
      })
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(queryKeys.favorites, context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites })
    },
  })
}
