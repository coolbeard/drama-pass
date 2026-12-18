import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // 标准写法，bun 与 node 运行时都能解析
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      // 开发期把 /api 代理到本地后端，生产由 Nginx/网关处理
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      // 支付页是后端输出的页面（非 API、免 Token、no-store），redirect 渠道由后端 302
      // /pay/result 是前端结果页（returnUrl 回跳落点），不能被代理到后端
      '/pay': {
        target: 'http://localhost:8787',
        changeOrigin: true,
        bypass: (req) => (req.url?.startsWith('/pay/result') ? req.url : undefined),
      },
    },
  },
  build: {
    // 播放器 vendor 块体积较大但按需加载，提高阈值避免噪音警告
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // 播放器库单独成块，便于缓存；首屏不加载
        manualChunks(id) {
          if (id.includes('hls.js') || id.includes('artplayer')) {
            return 'player-vendor'
          }
        },
      },
    },
  },
})
