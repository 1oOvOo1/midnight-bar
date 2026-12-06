import type { Message } from './types'

export interface ChatOpts {
  system: string
  messages: Message[]
  signal?: AbortSignal
  onDelta: (text: string) => void
  /** 请求地址：演示版用代理 /api/deepseek/...；自带 key 用直连 https://api.deepseek.com/... */
  url: string
  /** 自带 key 模式下的 Authorization 头（Bearer ...）；演示版留空，key 由代理注入 */
  authHeader?: string
  /** deepseek-flash（快）/ deepseek-v4-pro（质量高，先思考几秒） */
  model: string
}

/**
 * 流式调用 DeepSeek。演示版走代理（key 服务端注入），自带 key 走直连（浏览器带 key）。
 * 返回完整文本；每拿到一段增量就回调 onDelta。
 */
export async function streamChat({ system, messages, signal, onDelta, url, authHeader, model }: ChatOpts): Promise<string> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(authHeader ? { Authorization: authHeader } : {}) },
    body: JSON.stringify({
      model,
      stream: true,
      temperature: 1.1,
      presence_penalty: 0.4,
      frequency_penalty: 0.5,
      // 两个模型都会先「思考」，思考也算在输出里，留足余量免得正文被截断
      max_tokens: 1500,
      messages: [{ role: 'system', content: system }, ...messages],
    }),
    signal,
  })

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '')
    throw new Error(
      res.status === 401
        ? 'DeepSeek 鉴权失败（401）：key 不对或余额不足。自带 key 模式请在 ⚙ 里检查你填的 key；演示版额度可能已用完。'
        : `DeepSeek 请求失败 (${res.status})：${detail.slice(0, 200)}`,
    )
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const s = line.trim()
      if (!s.startsWith('data:')) continue
      const data = s.slice(5).trim()
      if (data === '[DONE]') return full
      try {
        const delta = JSON.parse(data)?.choices?.[0]?.delta?.content
        if (delta) {
          full += delta
          onDelta(delta)
        }
      } catch {
        /* 跨 chunk 的半条 JSON，忽略 */
      }
    }
  }
  return full
}
