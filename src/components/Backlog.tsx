import { useEffect } from 'react'
import type { Message } from '../types'

/** 回顾：全屏叠层，按气泡列出完整对话历史。关闭：按钮 / Esc / 点空白 */
export function Backlog({
  messages,
  onClose,
  onClear,
}: {
  messages: Message[]
  onClose: () => void
  onClear: () => void
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col bg-[rgba(12,8,6,0.94)] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between border-b border-[var(--glass-brd)] px-4 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-sm tracking-widest text-[var(--amber-soft)]">回顾</span>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation()
              if (confirm('清空与 TA 的记忆？下次来 TA 就不记得之前聊过的了。')) onClear()
            }}
            className="rounded-full border border-[var(--glass-brd)] px-3 py-1.5 text-xs text-[var(--faint)] active:scale-95 hover:text-red-300"
          >
            清空记忆
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
            className="rounded-full border border-[var(--amber)]/50 px-4 py-1.5 text-sm text-[var(--amber-soft)] active:scale-95"
          >
            关闭 ✕
          </button>
        </div>
      </div>
      <div
        className="scroll-thin flex-1 space-y-3 overflow-y-auto px-4 py-3"
        onClick={(e) => e.stopPropagation()}
      >
        {messages.map((m, i) =>
          m.newTopic ? (
            <div key={i} className="flex items-center gap-3 py-1 text-xs text-[var(--faint)]">
              <span className="h-px flex-1 bg-[var(--glass-brd)]" />
              换了个话题
              <span className="h-px flex-1 bg-[var(--glass-brd)]" />
            </div>
          ) : (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                m.role === 'user' ? 'bubble-me rounded-br-md' : 'bubble-npc rounded-bl-md'
              }`}
            >
              {m.content}
            </div>
          </div>
          ),
        )}
        <div className="pt-2 text-center text-xs text-[var(--faint)]">点空白处、按 Esc 或上方「关闭」都能退出</div>
      </div>
    </div>
  )
}
