import { useRef, useState } from 'react'
import { DRINKS } from '../personas'
import type { Drink, Persona } from '../types'

interface Props {
  persona: Persona
  text: string
  live: boolean
  choices: string[]
  canRegen: boolean
  busy: boolean
  storyMode: boolean
  currentDrinkId?: string
  onPick: (c: string) => void
  onSend: (t: string) => void
  onOrder: (d: Drink) => void
  onRegen: () => void
  canUndo: boolean
  onUndo: () => void
  canNewTopic: boolean
  onNewTopic: () => void
  onOpenLog: () => void
  onHide: () => void
  onSpeak: () => void
}

export function DialogueBox(p: Props) {
  const [text, setText] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const recogRef = useRef<ReturnType<typeof startRecog> | null>(null)

  const submit = () => {
    const t = text.trim()
    if (!t || p.busy) return
    p.onSend(t)
    setText('')
  }

  const toggleMic = () => {
    if (listening) {
      recogRef.current?.stop()
      return
    }
    const base = text
    const r = startRecog(
      (s) => setText(base ? base + ' ' + s : s),
      () => setListening(false),
    )
    if (!r) {
      alert('这个浏览器不支持语音识别，建议用 Chrome 或 Edge。')
      return
    }
    recogRef.current = r
    setListening(true)
  }

  return (
    <div className="absolute inset-x-0 bottom-0 z-10">
      {p.choices.length > 0 && !p.busy && (
        <div className="flex flex-col gap-2 px-3 pb-2">
          {p.choices.map((c, i) => (
            <button
              key={i}
              onClick={() => p.onPick(c)}
              className="rise glass rounded-xl border border-[var(--glass-brd)] px-4 py-2.5 text-left text-[14px] leading-relaxed text-[var(--cream)] active:scale-[0.99]"
            >
              <span className="mr-2 text-[var(--amber-soft)]">{'ABCD'[i] ?? '·'}.</span>
              {c}
            </button>
          ))}
        </div>
      )}

      {menuOpen && (
        <div className="glass mx-3 mb-2 rounded-xl p-2">
          <div className="px-1 pb-1.5 text-xs text-[var(--faint)]">🍸 点杯酒 · 选今晚想怎么聊</div>
          <div className="flex flex-col gap-1">
            {DRINKS.map((d) => {
              const active = d.id === p.currentDrinkId
              return (
                <button
                  key={d.id}
                  disabled={p.busy}
                  onClick={() => {
                    p.onOrder(d)
                    setMenuOpen(false)
                  }}
                  className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition active:scale-[0.99] disabled:opacity-40 ${
                    active ? 'bg-[var(--amber)]/15' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-base">{d.emoji}</span>
                  <span className="flex-1 leading-tight">
                    <span className={active ? 'text-[var(--amber-soft)]' : 'text-[var(--cream)]'}>{d.name}</span>
                    <span className="ml-2 text-[12px] text-[var(--muted)]">{d.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="glass border-t px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-y-1">
          <span
            className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium"
            style={{ background: `${p.persona.accent}2e`, color: 'var(--cream)' }}
          >
            {p.persona.name}
          </span>
          <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 whitespace-nowrap text-xs text-[var(--faint)]">
            <button onClick={p.onSpeak} className="active:scale-95 hover:text-[var(--amber-soft)]">🔊 读</button>
            <button onClick={p.onHide} className="active:scale-95 hover:text-[var(--amber-soft)]">⤓ 隐藏</button>
            <button onClick={p.onOpenLog} className="active:scale-95">⤴ 回顾</button>
            {p.canUndo && (
              <button onClick={p.onUndo} title="撤掉你上一句和 TA 的回复" className="active:scale-95 hover:text-[var(--amber-soft)]">↶ 回退</button>
            )}
            {p.canRegen && (
              <button onClick={p.onRegen} className="active:scale-95 hover:text-[var(--amber-soft)]">↻ 换一条</button>
            )}
            {p.canNewTopic && (
              <button onClick={p.onNewTopic} title="结束当前话题或故事，聊点别的" className="active:scale-95 hover:text-[var(--amber-soft)]">⇄ 换话题</button>
            )}
          </div>
        </div>

        <div
          className={`scroll-thin max-h-28 min-h-[3.2em] overflow-y-auto whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--cream)] ${
            p.live ? 'caret' : ''
          }`}
        >
          {p.text}
        </div>

        <div className="mt-2 flex items-end gap-2">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className={`shrink-0 rounded-full border px-3 py-2.5 text-sm transition active:scale-95 ${
              menuOpen ? 'border-[var(--amber)] text-[var(--amber-soft)]' : 'border-[var(--glass-brd)] text-[var(--muted)]'
            }`}
          >
            🍸
          </button>
          <button
            onClick={toggleMic}
            title="按住说话（语音识别）"
            className={`shrink-0 rounded-full border px-3 py-2.5 text-sm transition active:scale-95 ${
              listening ? 'border-red-400 bg-red-500/20 text-red-200' : 'border-[var(--glass-brd)] text-[var(--muted)]'
            }`}
          >
            {listening ? '●' : '🎤'}
          </button>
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
            placeholder={p.storyMode ? '选一个，或自己写…' : '和 TA 说点什么…'}
            className="max-h-28 flex-1 resize-none rounded-2xl border border-[var(--glass-brd)] bg-[var(--bar-2)]/80 px-4 py-2.5 text-[15px] text-[var(--cream)] outline-none placeholder:text-[var(--faint)] focus:border-[var(--amber)]/50"
          />
          <button
            onClick={submit}
            disabled={p.busy || !text.trim()}
            className="mb-0.5 shrink-0 rounded-full bg-[var(--amber)] px-4 py-2.5 text-sm font-medium text-[#1a1310] transition active:scale-95 disabled:opacity-30"
          >
            递过去
          </button>
        </div>
      </div>
    </div>
  )
}

/** 浏览器语音识别(Web Speech API)；不支持时返回 null */
function startRecog(onText: (s: string) => void, onEnd: () => void) {
  const SR =
    (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
      .SpeechRecognition ||
    (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition
  if (!SR) return null
  const r = new SR()
  r.lang = 'zh-CN'
  r.interimResults = true
  r.continuous = false
  r.onresult = (e: any) => {
    let s = ''
    for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript
    onText(s)
  }
  r.onend = onEnd
  r.onerror = onEnd
  r.start()
  return r as { stop: () => void }
}
