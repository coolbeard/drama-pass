import { lazy, Suspense } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/HomePage'

// 播放页与追剧清单按需加载（播放器体积较大，不拖慢首屏）
const WatchPage = lazy(() =>
  import('@/pages/WatchPage').then((m) => ({ default: m.WatchPage })),
)
const SubscribePanel = lazy(() =>
  import('@/pages/SubscribePage').then((m) => ({ default: m.SubscribePanel })),
)
const PayResultPage = lazy(() =>
  import('@/pages/PayResultPage').then((m) => ({ default: m.PayResultPage })),
)
const WatchlistPage = lazy(() =>
  import('@/pages/WatchlistPage').then((m) => ({ default: m.WatchlistPage })),
)
const authModule = () => import('@/pages/AuthPage')
const LoginPage = lazy(() => authModule().then((m) => ({ default: m.AuthPage })))
// 个人中心各面板共享同一个按需 chunk
const dashboardModule = () => import('@/pages/DashboardPage')
const DashboardPage = lazy(() => dashboardModule().then((m) => ({ default: m.DashboardPage })))
const DashboardHome = lazy(() => dashboardModule().then((m) => ({ default: m.DashboardHome })))
const FavoritesPanel = lazy(() => dashboardModule().then((m) => ({ default: m.FavoritesPanel })))
const HistoryPanel = lazy(() => dashboardModule().then((m) => ({ default: m.HistoryPanel })))
const PlaceholderPanel = lazy(() => dashboardModule().then((m) => ({ default: m.PlaceholderPanel })))
const FeedbackPanel = lazy(() =>
  import('@/pages/FeedbackPage').then((m) => ({ default: m.FeedbackPanel })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<div className="mx-auto max-w-300 px-6 py-10"><p className="py-12 text-center text-muted">加载中...</p></div>}>
          <Routes>
            {/* 播放页独立：不带 header，沉浸观看（左播放器 + 右选集） */}
            <Route path="watch/:dramaId" element={<WatchPage />} />
            <Route path="watch/:dramaId/:episodeParam" element={<WatchPage />} />
            {/* 登录/注册独立：不带 header，集中注意力 */}
            <Route path="login" element={<LoginPage mode="login" />} />
            <Route path="register" element={<LoginPage mode="register" />} />
            {/* 支付回跳结果页独立：不带 header，适配支付小窗口 */}
            <Route path="pay/result" element={<PayResultPage />} />
            <Route element={<AppLayout />}>
              <Route index element={<HomePage />} />
              <Route path="watchlist" element={<WatchlistPage />} />
              <Route path="dashboard" element={<DashboardPage />}>
                <Route index element={<DashboardHome />} />
                <Route path="favorites" element={<FavoritesPanel />} />
                <Route path="history" element={<HistoryPanel />} />
                <Route path="subscribe" element={<SubscribePanel />} />
                <Route path="language" element={<PlaceholderPanel menuKey="language" />} />
                <Route path="settings" element={<PlaceholderPanel menuKey="settings" />} />
                <Route path="feedback" element={<FeedbackPanel />} />
                <Route path="policy" element={<PlaceholderPanel menuKey="policy" />} />
              </Route>
              <Route path="*" element={<HomePage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
