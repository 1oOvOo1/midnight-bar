import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load .env.local / .env — DEEPSEEK_API_KEY stays server-side (dev proxy).
  const env = loadEnv(mode, process.cwd(), '')
  const key = env.DEEPSEEK_API_KEY || ''
  const dashKey = env.DASHSCOPE_API_KEY || ''

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        // Browser calls /api/deepseek/* with NO key; the proxy injects it.
        '/api/deepseek': {
          target: 'https://api.deepseek.com',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api\/deepseek/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (key) proxyReq.setHeader('Authorization', `Bearer ${key}`)
            })
          },
        },
        // 阿里云百炼 DashScope（Qwen-TTS 语音合成），key 服务端注入
        '/api/dashscope': {
          target: 'https://dashscope.aliyuncs.com',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/api\/dashscope/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (dashKey) proxyReq.setHeader('Authorization', `Bearer ${dashKey}`)
            })
          },
        },
      },
    },
  }
})
