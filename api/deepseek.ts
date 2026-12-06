// Vercel Function：把 /api/deepseek/* 代理到 DeepSeek，服务端注入 key，流式(SSE)透传。
// 子路径由 vercel.json 的 rewrite 以 ?__path=/xxx 传进来（catch-all 文件路由对多段路径不稳，故改此法）。
export const config = { runtime: 'edge' }

const TARGET = 'https://api.deepseek.com'

export default async function handler(req: Request): Promise<Response> {
  const key = process.env.DEEPSEEK_API_KEY
  if (!key) return new Response('Missing DEEPSEEK_API_KEY', { status: 500 })

  const url = new URL(req.url)
  const path = url.searchParams.get('__path') || '/'

  const upstream = await fetch(TARGET + path, {
    method: req.method,
    headers: {
      'Content-Type': req.headers.get('content-type') ?? 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text(),
  })

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}
