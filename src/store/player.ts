/**
 * Zustand：管理客户端状态（播放器偏好等，非服务端数据）
 * 服务端数据一律走 TanStack Query，二者分工明确
 */
import { create } from 'zustand'

type Quality = 'auto' | 'high' | 'medium' | 'low'

interface PlayerState {
  /** 倍速 */
  rate: number
  /** 清晰度偏好 */
  quality: Quality
  /** 音量 */
  volume: number
  setRate: (rate: number) => void
  setQuality: (quality: Quality) => void
  setVolume: (volume: number) => void
}

const RATES = [0.75, 1, 1.25, 1.5, 2]

export const usePlayerStore = create<PlayerState>((set) => ({
  rate: 1,
  quality: 'auto',
  volume: 1,
  setRate: (rate) => set({ rate }),
  setQuality: (quality) => set({ quality }),
  setVolume: (volume) => set({ volume }),
}))

export { RATES }
export type { Quality }
