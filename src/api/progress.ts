/**
 * 观看进度本地存储
 * 后端 OpenAPI 未提供历史/进度接口，故续播进度保存在 localStorage。
 * 若后续后端补上接口，只需把这里换成 httpClient 调用即可。
 */
import i18n from '@/i18n'
import type { WatchProgress } from '@/types'

const KEY = 'dramapass:progress'

function readAll(): Record<number, WatchProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}')
  } catch {
    return {}
  }
}

function writeAll(all: Record<number, WatchProgress>) {
  localStorage.setItem(KEY, JSON.stringify(all))
}

export const progressStore = {
  /** 读取某部剧的观看进度 */
  get(videoId: number): WatchProgress | null {
    return readAll()[videoId] ?? null
  },

  /** 保存/覆盖进度（播放页节流上报时调用） */
  save(
    videoId: number,
    progress: Omit<WatchProgress, 'videoId' | 'updatedAt' | 'title' | 'cover'>,
    snapshot: { title: string; cover: string },
  ) {
    const all = readAll()
    const prev = all[videoId]
    all[videoId] = {
      videoId,
      title: snapshot.title || prev?.title || `${i18n.t('common.drama')} ${videoId}`,
      cover: snapshot.cover || prev?.cover || '',
      ...progress,
      updatedAt: new Date().toISOString(),
    }
    writeAll(all)
  },

  /** 追剧清单：所有有进度的剧，按更新时间倒序 */
  list(): WatchProgress[] {
    return Object.values(readAll()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
  },
}
