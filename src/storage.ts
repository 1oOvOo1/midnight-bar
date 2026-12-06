import type { Message, Persona } from './types'

const KEY = 'midnightbar.v1'

interface Store {
  lastPersonaId?: string
  convos: Record<string, Message[]>
  customPersonas?: Persona[]
  /** 每位调酒师当前点着的酒（id），刷新后保持故事模式等状态 */
  drinks?: Record<string, string>
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { convos: {} }
    const s = JSON.parse(raw) as Store
    return { lastPersonaId: s.lastPersonaId, convos: s.convos ?? {}, customPersonas: s.customPersonas ?? [], drinks: s.drinks ?? {} }
  } catch {
    return { convos: {} }
  }
}

function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    return true
  } catch {
    return false // 隐私模式 / 配额满
  }
}

/** 读某位调酒师的历史对话；没有则 null */
export function loadConvo(id: string): Message[] | null {
  const c = read().convos[id]
  return c && c.length ? c : null
}

/** 存某位调酒师的对话（限最近 60 条），并记住最后见的是谁 */
export function saveConvo(id: string, msgs: Message[]) {
  const s = read()
  s.convos[id] = msgs.slice(-60)
  s.lastPersonaId = id
  write(s)
}

export function loadLastPersona(): string | null {
  return read().lastPersonaId ?? null
}

/** 清空与某位调酒师的记忆 */
export function clearConvo(id: string) {
  const s = read()
  delete s.convos[id]
  if (s.drinks) delete s.drinks[id]
  write(s)
}

export function loadDrinkId(id: string): string | undefined {
  return read().drinks?.[id]
}

export function saveDrinkId(id: string, drinkId: string | undefined) {
  const s = read()
  const drinks = { ...(s.drinks ?? {}) }
  if (drinks[id] === drinkId) return
  if (drinkId) drinks[id] = drinkId
  else delete drinks[id]
  s.drinks = drinks
  write(s)
}

/** 玩家自定义调酒师 */
export function loadCustomPersonas(): Persona[] {
  return read().customPersonas ?? []
}

export function saveCustomPersonas(ps: Persona[]): boolean {
  const s = read()
  s.customPersonas = ps
  return write(s)
}

/** 整包存档导出/导入(JSON 字符串) */
export function exportSave(): string {
  return localStorage.getItem(KEY) ?? '{}'
}

export function importSave(json: string): boolean {
  try {
    JSON.parse(json) // 校验
    localStorage.setItem(KEY, json)
    return true
  } catch {
    return false
  }
}
