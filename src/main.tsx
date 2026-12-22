import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import App from './App'
import { initPixels } from '@/api/pixels'
import './styles/global.css'

// 广告像素：抓落地点击 ID + 按后台配置加载 Meta/TikTok 基础代码。
// fire-and-forget，失败静默，不阻塞首屏渲染。
void initPixels()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
