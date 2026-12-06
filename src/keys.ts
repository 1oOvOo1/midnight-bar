/**
 * API key 模式：
 * - 'demo' 演示版：走服务端代理 /api/*，用我方 key（限额）。
 * - 'byo'  自带 key：浏览器直连国产 API（api.deepseek.com / dashscope.aliyuncs.com），
 *          带玩家自己填的 key。key 只存本机 localStorage，不上传任何服务器。
 * 国产 API 已放开 CORS 且国内可直连，所以自带 key 模式国内免翻墙。
 */
export type KeyMode = 'demo' | 'byo'

/** 下载版（便携版，双击 index.html 打开）：没有服务端代理，只能自带 key */
export const PORTABLE = import.meta.env.MODE === 'portable'

const K_MODE = 'mb.keyMode'
const K_DEEPSEEK = 'mb.key.deepseek'
const K_DASHSCOPE = 'mb.key.dashscope'

export function getKeyMode(): KeyMode {
  if (PORTABLE) return 'byo'
  return localStorage.getItem(K_MODE) === 'byo' ? 'byo' : 'demo'
}
export function setKeyMode(m: KeyMode) {
  localStorage.setItem(K_MODE, m)
}

export function getUserKey(svc: 'deepseek' | 'dashscope'): string {
  return localStorage.getItem(svc === 'deepseek' ? K_DEEPSEEK : K_DASHSCOPE) ?? ''
}
export function setUserKey(svc: 'deepseek' | 'dashscope', v: string) {
  localStorage.setItem(svc === 'deepseek' ? K_DEEPSEEK : K_DASHSCOPE, v.trim())
}

/** 直连时的 API 地址（自带 key 用） */
const DIRECT = {
  deepseek: 'https://api.deepseek.com/chat/completions',
  dashscope: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
}
/** 代理地址（演示版用；key 由服务端注入） */
const PROXY = {
  deepseek: '/api/deepseek/chat/completions',
  dashscope: '/api/dashscope/api/v1/services/aigc/multimodal-generation/generation',
}

export interface Endpoint {
  url: string
  authHeader?: string
}
/** 返回该服务当前该用的地址与认证头；自带 key 模式但没填 key 时返回 error。 */
export function resolveEndpoint(
  svc: 'deepseek' | 'dashscope',
  mode: KeyMode,
  userKey: string,
): Endpoint | { error: 'no-key' } {
  if (mode === 'byo') {
    if (!userKey.trim()) return { error: 'no-key' }
    return { url: DIRECT[svc], authHeader: `Bearer ${userKey.trim()}` }
  }
  return { url: PROXY[svc] }
}
