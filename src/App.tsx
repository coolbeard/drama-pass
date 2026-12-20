import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/HomePage'
import { WatchPage } from '@/pages/WatchPage'
import { WatchlistPage } from '@/pages/WatchlistPage'
import { AuthPage } from '@/pages/AuthPage'
import { PayResultPage } from '@/pages/PayResultPage'
import {
  DashboardPage,
  DashboardHome,
  FavoritesPanel,
  HistoryPanel,
} from '@/pages/DashboardPage'
import { SubscribePanel } from '@/pages/SubscribePage'
import { FeedbackPanel } from '@/pages/FeedbackPage'
import { PolicyPanel } from '@/pages/PolicyPage'
import { SettingsPanel } from '@/pages/SettingsPage'
import { LanguagePanel } from '@/pages/LanguagePage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // me/favorites 等进页面就挂上的查询，5 分钟内复用缓存，减少重复请求。
      // 支付成功后的会员刷新由订阅页/结果页主动 refetch 兜底，不受此值影响。
      staleTime: 300_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

// data router（RouterProvider）：官方主推的路由模式，支持 loader/action/errorElement 等能力。
// 页面全部静态引入：不做按需加载，切换时组件立即挂载，统一走 .page-in 淡入，
// 避免 lazy chunk 首次下载触发 Suspense 导致整页「加载中...」闪一下。
const router = createBrowserRouter([
  // 播放页独立：不带 header，沉浸观看（左播放器 + 右选集）
  { path: 'watch/:dramaId', element: <WatchPage /> },
  { path: 'watch/:dramaId/:episodeParam', element: <WatchPage /> },
  // 登录/注册独立：不带 header，集中注意力
  { path: 'login', element: <AuthPage mode="login" /> },
  { path: 'register', element: <AuthPage mode="register" /> },
  // 支付回跳结果页独立：不带 header，支付完成后跳回展示
  { path: 'pay/result', element: <PayResultPage /> },
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'watchlist', element: <WatchlistPage /> },
      {
        path: 'dashboard',
        element: <DashboardPage />,
        children: [
          { index: true, element: <DashboardHome /> },
          { path: 'favorites', element: <FavoritesPanel /> },
          { path: 'history', element: <HistoryPanel /> },
          { path: 'subscribe', element: <SubscribePanel /> },
          { path: 'language', element: <LanguagePanel /> },
          { path: 'settings', element: <SettingsPanel /> },
          { path: 'feedback', element: <FeedbackPanel /> },
          { path: 'policy', element: <PolicyPanel /> },
        ],
      },
      { path: '*', element: <HomePage /> },
    ],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}
