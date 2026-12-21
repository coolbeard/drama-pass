import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import pkg from './package.json'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const websiteId = env.VITE_UMAMI_ID?.trim()
  const flag = env.VITE_UMAMI_ENABLED
  // 默认 dev(serve) 不加载 Umami、build 才加载；VITE_UMAMI_ENABLED=true/false 可强制覆盖
  const umamiOn = flag === 'true' || (flag !== 'false' && command === 'build' && !!websiteId)

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // 按环境注入 Umami 脚本：dev 的 HTML 里根本没有这个 script，不会加载更不会上报。
        name: 'inject-umami',
        transformIndexHtml(html) {
          const tag = umamiOn
            ? `<script defer src="https://cloud.umami.is/script.js" data-website-id="${websiteId}"></script>`
            : '<!-- Umami 按环境配置关闭（dev 默认关闭，可用 VITE_UMAMI_ENABLED 覆盖） -->'
          return html.replace('<!-- UMAMI_SCRIPT -->', tag)
        },
      },
    ],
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
  }
})
