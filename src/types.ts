export type Role = 'user' | 'assistant'

export interface Message {
  role: Role
  content: string
  /** 故事模式：从回复里解析出的分支选项 */
  options?: string[]
  /** 调酒师这条回复的神情（存下来，发给模型时补回【情绪】标记） */
  mood?: 'calm' | 'happy' | 'serious'
  /** 「换个话题」的分隔点：发给模型的历史从这里开始 */
  newTopic?: boolean
}

/** 日常陪伴 / 故事续写 */
export type Mood = 'chat' | 'story'

export interface Drink {
  id: string
  name: string
  emoji: string
  desc: string
  mood: Mood
  /** 下给模型的基调提示 */
  tone: string
}

export interface Persona {
  id: string
  name: string
  tagline: string
  /** 主题强调色(十六进制) */
  accent: string
  /** 招牌酒 */
  signature: string
  /** 切换到 TA 时的开场白 */
  opening: string
  /** 角色系统提示词(不含通用底线与模式指令) */
  system: string
  /** few-shot 示例对话，教模型学说话语气 */
  examples?: { u: string; a: string }[]
  /** 自定义角色的立绘(data URL)；内置角色留空，用 /portraits/{id}.png */
  portrait?: string
  /** 是否玩家自定义 */
  custom?: boolean
  /** Qwen-TTS 音色名 */
  voice?: string
}
