export type Emotion = 'calm' | 'happy' | 'serious'

const MAP: Record<string, Emotion> = { 平和: 'calm', 开心: 'happy', 认真: 'serious' }

/** 【情绪:X】标记。约定写在回复开头，但模型偶尔会在中间再写一个，所以全文都要找、都要去掉 */
const ANY = /[【[]\s*情绪\s*[:：]\s*(平和|开心|认真)\s*[】\]][ \t]*/g

/** 取第一个标记作为神情，并从正文里去掉所有标记 */
export function parseMood(text: string): { mood: Emotion | null; rest: string } {
  const m = text.match(/[【[]\s*情绪\s*[:：]\s*(平和|开心|认真)\s*[】\]]/)
  const rest = text.replace(ANY, '').replace(/\n{3,}/g, '\n\n').trimStart()
  return { mood: m ? MAP[m[1]] : null, rest }
}

/** 流式显示用：去掉完整的标记，并把末尾还没写完的「【情绪:」先藏起来，别让它闪出来 */
export function liveStrip(text: string): string {
  return parseMood(text).rest.replace(/[【[](\s*情(\s*绪(\s*[:：][^】\]\n]{0,4})?)?)?$/, '')
}

/**
 * 下载版（单一 HTML）把全部立绘以 data URI 注入到 window.__MB_PORTRAITS__，
 * 这样一个文件就能打开（手机上无需随附 portraits 文件夹）。
 * 在线版 / 开发版此值为 undefined，正常走 portraits/*.webp 文件。
 */
const INLINE = (globalThis as Record<string, unknown>).__MB_PORTRAITS__ as
  | Record<string, string>
  | undefined

/** 按文件名(不含扩展名，如 `deepseek_talk_happy`)拿到立绘地址 */
export function portraitUrl(name: string): string {
  return INLINE?.[name] ?? `${import.meta.env.BASE_URL}portraits/${name}.webp`
}

export function portraitSrc(id: string, emotion: Emotion, pose: Pose = 'talk'): string {
  const suffix = emotion === 'happy' ? '_happy' : emotion === 'serious' ? '_serious' : ''
  return portraitUrl(`${id}${pose === 'talk' ? '_talk' : ''}${suffix}`)
}

/** 立绘姿态：talk = 面对面聊天（默认）；mix = 正在调酒（点单时） */
export type Pose = 'talk' | 'mix'
