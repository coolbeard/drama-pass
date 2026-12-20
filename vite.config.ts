import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import pkg from './package.json'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 客户端版本：来自 package.json，编译期注入，用于统计头 X-App-Version
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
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
      // 支付页 GET /api/pay/{orderId} 同属 /api，自动走这里；前端结果页 /pay/result 不带 /api 前缀，走 SPA
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    // 播放器 vendor 块体积较大，提高阈值避免噪音警告
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        // 播放器库单独成块，便于长期缓存（随首屏一起加载）
        manualChunks(id) {
          if (id.includes('hls.js') || id.includes('artplayer')) {
            return 'player-vendor'
          }
        },
      },
    },
  },
})
