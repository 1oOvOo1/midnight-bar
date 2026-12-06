import { useEffect, useRef } from 'react'
import type { Message } from '../types'

interface Props {
  messages: Message[]
  /** 正在流式输出的助手文本（为空表示没有进行中的回复） */
  streaming: string
  thinking: boolean
  /** 故事模式：最新一条的分支选项 */
  choices?: string[]
  onPick?: (choice: string) => void
}

export function ChatLog({ messages, streaming, thinking, choices, onPick }: Props) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, streaming, thinking, choices])

  return (
    <div className="scroll-thin flex-1 space-y-3 overflow-y-auto px-4 py-3">
      {messages.map((m, i) => (
        <Bubble key={i} role={m.role} text={m.content} />
      ))}
      {streaming && <Bubble role="assistant" text={streaming} live />}
      {thinking && !streaming && <Bubble role="assistant" text="" live />}

      {choices && choices.length > 0 && onPick && (
        <div className="flex flex-col gap-2 pt-1">
          {choices.map((c, i) => (
            <button
              key={i}
              onClick={() => onPick(c)}
              className="rise glass rounded-xl border border-[var(--glass-brd)] px-4 py-2.5 text-left text-[14px] leading-relaxed text-[var(--cream)] transition active:scale-[0.99]"
            >
              <span className="mr-2 text-[var(--amber-soft)]">{'ABCD'[i] ?? '·'}.</span>
              {c}
            </button>
          ))}
        </div>
      )}

      <div ref={endRef} />
    </div>
  )
}

function Bubble({
  role,
  text,
  live,
}: {
  role: Message['role']
  text: string
  live?: boolean
}) {
  const me = role === 'user'
  return (
    <div className={`flex ${me ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`rise max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
          me ? 'bubble-me rounded-br-md' : 'bubble-npc rounded-bl-md'
        } ${live ? 'caret' : ''} ${live && !text ? 'min-h-[1.5em] min-w-[2em]' : ''}`}
      >
        {text}
      </div>
    </div>
  )
}
