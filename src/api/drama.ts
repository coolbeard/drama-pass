/**
 * 短剧 API —— 对齐后端 OpenAPI，页面只调用这一层
 */
import { httpClient } from './client'
import type {
  AdItem,
  AdPixel,
  Category,
  HomeFeed,
  HomeSection,
  VideoDetail,
  VideoList,
  VideoQuery,
} from '@/types'

export const dramaApi = {
  /** 分页短剧列表（支持分类/关键词/评分/状态/平台筛选） */
  getVideos(query: VideoQuery = {}): Promise<VideoList> {
    return httpClient.get('/video', { params: query })
  },

  /** 短剧详情（含分集播放列表） */
  getDetail(id: number, source = 'home'): Promise<VideoDetail> {
    return httpClient.get(`/video/${id}`, { params: { source } })
  },

  /** 系统配置（分类、广告位等） */
  getConfig(): Promise<{
    categories: Category[]
    ads?: Record<string, AdItem[]>
    /** 广告像素：后台配置，出现哪个平台才加载对应基础代码 */
    adPixels?: AdPixel[]
    [key: string]: unknown
  }> {
    return httpClient.get('/config')
  },

  /** 首页数据：横屏广告 banner（/config）+ 后端编排楼层（/video/home） */
  async getHomeFeed(): Promise<HomeFeed> {
    // 注意：响应拦截器已拆包，axios 泛型会被推断成 AxiosResponse，须断言为拆包后的类型
    const homePromise = httpClient.get('/video/home') as Promise<{ sections: HomeSection[] }>
    const [config, home] = await Promise.all([this.getConfig(), homePromise])

    // 横屏 banner：只取有图的 image_banner，按 weight 降序
    const banners = (config.ads?.home_banner ?? [])
      .filter((ad) => ad.kind === 'image' && !!ad.mediaUrl)
      .sort((a, b) => b.weight - a.weight)

    return { banners, sections: home.sections }
  },
}
