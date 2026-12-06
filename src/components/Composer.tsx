import { useState } from 'react'
import { DRINKS } from '../personas'
import type { Drink } from '../types'

interface Props {
  disabled: boolean
  storyMode?: boolean
  currentDrinkId?: string
  onSend: (text: string) => void
  onOrder: (drink: Drink) => void
}

export function Composer({ disabled, storyMode, currentDrinkId, onSend, onOrder }: Props) {
  const [text, setText] = useState('')

  const submit = () => {
    const t = text.trim()
    if (!t || disabled) return
    onSend(t)
    setText('')
  }

  return (
    <div className="glass border-t px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
      {/* 酒单 = 模式选择 */}
      <div className="scroll-thin -mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {DRINKS.map((d) => {
          const active = d.id === currentDrinkId
          return (
            <button
              key={d.id}
              disabled={disabled}
              onClick={() => onOrder(d)}
              title={d.desc}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] transition disabled:opacity-40 ${
                active
                  ? 'border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber-soft)]'
                  : 'border-[var(--glass-brd)] text-[var(--muted)] active:scale-95'
              }`}
            >
              {d.emoji} {d.name}
            </button>
          )
        })}
      </div>

      {/* 输入 */}
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          rows={1}
          placeholder={storyMode ? '选上面，或自己说他会怎么做…' : '和 TA 说点什么…'}
          className="max-h-32 flex-1 resize-none rounded-2xl border border-[var(--glass-brd)] bg-[var(--bar-2)] px-4 py-2.5 text-[15px] text-[var(--cream)] outline-none placeholder:text-[var(--faint)] focus:border-[var(--amber)]/50"
        />
        <button
          onClick={submit}
          disabled={disabled || !text.trim()}
          className="mb-0.5 shrink-0 rounded-full bg-[var(--amber)] px-4 py-2.5 text-sm font-medium text-[#1a1310] transition active:scale-95 disabled:opacity-30"
        >
          递过去
        </button>
      </div>
    </div>
  )
}
