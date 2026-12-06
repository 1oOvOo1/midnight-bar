export type Emotion = 'calm' | 'happy' | 'serious'

const MAP: Record<string, Emotion> = { 平和: 'calm', 开心: 'happy', 认真: 'serious' }

/** 回复开头的【情绪:X】标记 */
const RE = /^\s*[【[]\s*情绪\s*[:：]\s*(平和|开心|认真)\s*[】\]]\s*/

export function parseMood(text: string): { mood: Emotion | null; rest: string } {
  const m = text.match(RE)
  if (m) return { mood: MAP[m[1]], rest: text.slice(m[0].length) }
  return { mood: null, rest: text }
}

/** 流式显示用：标记未闭合时先隐藏，别让「【情绪:」闪出来 */
export function liveStrip(text: string): string {
  const { mood, rest } = parseMood(text)
  if (mood !== null) return rest
  if (/^\s*[【[][^】\]]{0,10}$/.test(text)) return ''
  return rest
}

/** 立绘姿态：talk = 面对面聊天（默认）；mix = 正在调酒（点单时） */
export type Pose = 'talk' | 'mix'

export function portraitSrc(id: string, emotion: Emotion, pose: Pose = 'talk'): string {
  const suffix = emotion === 'happy' ? '_happy' : emotion === 'serious' ? '_serious' : ''
  return `${import.meta.env.BASE_URL}portraits/${id}${pose === 'talk' ? '_talk' : ''}${suffix}.png`
}
