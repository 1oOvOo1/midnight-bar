/**
 * 朗读前清理：去掉括号里的动作/旁白描写（（…）、(…)、【…】），
 * 只留下真正要念的台词。合并多余空白。默认在朗读时调用。
 */
export function stripForSpeech(text: string): string {
  let t = text
  for (let i = 0; i < 3; i++) {
    t = t
      .replace(/（[^（）]*）/g, '')
      .replace(/\([^()]*\)/g, '')
      .replace(/【[^【】]*】/g, '')
  }
  return t.replace(/\s{2,}/g, ' ').trim()
}

/**
 * 阿里云百炼 Qwen-TTS 语音合成（经 /api/dashscope 代理，key 服务端注入）。
 * 返回一个音频 URL（.wav，24h 有效），拿不到则 null。
 */
export async function synthSpeech(
  text: string,
  voice: string,
  endpoint: { url: string; authHeader?: string },
): Promise<string | null> {
  try {
    const res = await fetch(endpoint.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(endpoint.authHeader ? { Authorization: endpoint.authHeader } : {}) },
      body: JSON.stringify({
        model: 'qwen3-tts-flash',
        input: { text: text.slice(0, 600), voice, language_type: 'Chinese' },
      }),
    })
    if (!res.ok) return null
    const j = await res.json()
    return j?.output?.audio?.url ?? null
  } catch {
    return null
  }
}
