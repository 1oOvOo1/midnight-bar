import { useEffect, useRef, useState } from 'react'
import { Scene } from './components/Scene'
import { DialogueBox } from './components/DialogueBox'
import { Backlog } from './components/Backlog'
import { streamChat } from './api'
import { PERSONAS, buildSystem } from './personas'
import { parseStory } from './story'
import { parseMood, liveStrip, type Emotion } from './mood'
import { synthSpeech, stripForSpeech } from './tts'
import { PORTABLE, getKeyMode, getUserKey, setKeyMode as saveKeyMode, setUserKey as saveUserKey, resolveEndpoint, type KeyMode } from './keys'
import { Settings } from './components/Settings'
import {
  loadConvo,
  saveConvo,
  loadLastPersona,
  clearConvo,
  loadCustomPersonas,
  saveCustomPersonas,
} from './storage'
import type { Drink, Message, Persona } from './types'

const MAX_SENT = 24

const allAtLoad = [...PERSONAS, ...loadCustomPersonas()]
const initialId = (() => {
  const id = loadLastPersona()
  return id && allAtLoad.some((p) => p.id === id) ? id : PERSONAS[0].id
})()
const openingOf = (id: string) => allAtLoad.find((p) => p.id === id)?.opening ?? PERSONAS[0].opening

export default function App() {
  const [customPersonas, setCustomPersonas] = useState<Persona[]>(() => loadCustomPersonas())
  const personas = [...PERSONAS, ...customPersonas]
  const [personaId, setPersonaId] = useState(initialId)
  const persona = personas.find((p) => p.id === personaId) ?? PERSONAS[0]

  const [messages, setMessages] = useState<Message[]>(
    () => loadConvo(initialId) ?? [{ role: 'assistant', content: openingOf(initialId) }],
  )
  const [drink, setDrink] = useState<Drink | undefined>(undefined)
  const [emotion, setEmotion] = useState<Emotion>('calm')
  const [streaming, setStreaming] = useState('')
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [boxHidden, setBoxHidden] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(() => PORTABLE && !getUserKey('deepseek'))
  const [voiceOn, setVoiceOn] = useState(() => localStorage.getItem('mb.voice') === '1')
  // 朗读括号里的动作描写？默认关（不读）。设置里可开。
  const [readParens, setReadParens] = useState(() => localStorage.getItem('mb.readParens') === '1')
  // key 模式：演示版(走代理/我方key/限额) 或 自带key(直连国产API)
  const [keyMode, setKeyMode] = useState<KeyMode>(() => getKeyMode())
  const [dsKey, setDsKey] = useState(() => getUserKey('deepseek'))
  const [dashKey, setDashKey] = useState(() => getUserKey('dashscope'))
  const abortRef = useRef<AbortController | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const busy = thinking || streaming !== ''
  const storyMode = drink?.mood === 'story'

  // 持久化：每次对话变化就存盘（长期记忆）
  useEffect(() => {
    saveConvo(personaId, messages)
  }, [messages, personaId])

  async function generate(history: Message[], active?: Drink) {
    const isStory = (active?.mood ?? 'chat') === 'story'
    const ep = resolveEndpoint('deepseek', keyMode, dsKey)
    if ('error' in ep) {
      setError('还没填你的 DeepSeek key。点右上角 ⚙ 填入，或把模式切回「演示版」。')
      return
    }
    setThinking(true)
    setError(null)
    const ac = new AbortController()
    abortRef.current = ac
    try {
      let acc = ''
      await streamChat({
        url: ep.url,
        authHeader: ep.authHeader,
        system: buildSystem(persona, isStory ? 'story' : 'chat', active),
        messages: history.slice(-MAX_SENT).map(({ role, content }) => ({ role, content })),
        signal: ac.signal,
        onDelta: (d) => {
          acc += d
          const pm = parseMood(acc)
          if (pm.mood) setEmotion(pm.mood)
          const shown = liveStrip(acc)
          setStreaming(isStory ? parseStory(shown).narrative || shown : shown)
        },
      })
      const pm = parseMood(acc)
      if (pm.mood) setEmotion(pm.mood)
      const done: Message = isStory
        ? { role: 'assistant', ...fromStory(pm.rest) }
        : { role: 'assistant', content: pm.rest }
      setMessages((m) => [...m, done])
      if (voiceOn) void playLine(done.content)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message)
    } finally {
      setStreaming('')
      setThinking(false)
      abortRef.current = null
    }
  }

  async function runTurn(userContent: string, ordered?: Drink) {
    if (busy) return
    const active = ordered ?? drink
    if (ordered) setDrink(ordered)
    const history: Message[] = [...messages, { role: 'user', content: userContent }]
    setMessages(history)
    await generate(history, active)
  }

  async function regenerate() {
    if (busy) return
    const idx = messages.map((m) => m.role).lastIndexOf('assistant')
    if (idx <= 0) return
    const history = messages.slice(0, idx)
    setMessages(history)
    await generate(history, drink)
  }

  function switchPersona(id: string) {
    if (id === personaId || busy) return
    abortRef.current?.abort()
    const p = personas.find((x) => x.id === id)!
    setPersonaId(id)
    setDrink(undefined)
    setEmotion('calm')
    setError(null)
    setMessages(loadConvo(id) ?? [{ role: 'assistant', content: p.opening }])
  }

  async function playLine(text: string) {
    const toSpeak = readParens ? text : stripForSpeech(text)
    if (!toSpeak.trim()) return
    const ep = resolveEndpoint('dashscope', keyMode, dashKey)
    if ('error' in ep) {
      setError('语音要用百炼 key。点 ⚙ 在「自带 key」里填百炼 key，或切回「演示版」。')
      return
    }
    const url = await synthSpeech(toSpeak, persona.voice ?? 'Cherry', ep)
    if (!url) return
    if (!audioRef.current) audioRef.current = new Audio()
    audioRef.current.src = url
    audioRef.current.play().catch(() => {})
  }

  function toggleVoice() {
    const v = !voiceOn
    setVoiceOn(v)
    localStorage.setItem('mb.voice', v ? '1' : '0')
    if (!v) audioRef.current?.pause()
  }

  function clearMemory() {
    clearConvo(personaId)
    setDrink(undefined)
    setEmotion('calm')
    setLogOpen(false)
    setMessages([{ role: 'assistant', content: persona.opening }])
  }

  function addCustom(p: Persona) {
    const next = [...customPersonas, p]
    setCustomPersonas(next)
    if (!saveCustomPersonas(next)) alert('存不下了，可能立绘图太大或浏览器存储已满。')
  }

  function deleteCustom(id: string) {
    const next = customPersonas.filter((p) => p.id !== id)
    setCustomPersonas(next)
    saveCustomPersonas(next)
    clearConvo(id)
    if (personaId === id) {
      setPersonaId(PERSONAS[0].id)
      setDrink(undefined)
      setEmotion('calm')
      setMessages(loadConvo(PERSONAS[0].id) ?? [{ role: 'assistant', content: PERSONAS[0].opening }])
    }
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
  const boxText = streaming ? streaming : thinking ? '' : (lastAssistant?.content ?? '')
  const choices =
    storyMode && !busy && messages[messages.length - 1]?.role === 'assistant'
      ? (messages[messages.length - 1].options ?? [])
      : []
  const canRegen = !busy && messages.length > 1 && lastAssistant === messages[messages.length - 1]

  return (
    <div className="room relative mx-auto h-full max-w-md overflow-hidden">
      <Scene persona={persona} emotion={emotion} speaking={busy} />

      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-2.5">
        <span className="text-sm tracking-widest text-[var(--amber-soft)] drop-shadow-lg">深夜小酒馆</span>
        <div className="flex items-center gap-1.5">
          {personas.map((p) => {
            const on = p.id === personaId
            return (
              <button
                key={p.id}
                onClick={() => switchPersona(p.id)}
                title={p.name}
                className={`h-9 w-9 overflow-hidden rounded-full border-2 transition ${
                  on ? 'glow' : 'opacity-50 active:scale-95'
                }`}
                style={{ borderColor: on ? p.accent : 'var(--glass-brd)' }}
              >
                <img
                  src={p.portrait ?? `${import.meta.env.BASE_URL}portraits/${p.id}.png`}
                  alt={p.name}
                  className="h-full w-full object-cover object-[center_12%]"
                />
              </button>
            )
          })}
          <button
            onClick={toggleVoice}
            title={voiceOn ? '语音：开' : '语音：关'}
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 active:scale-95 ${
              voiceOn
                ? 'border-[var(--amber)] text-[var(--amber-soft)]'
                : 'border-[var(--glass-brd)] text-[var(--muted)] opacity-70'
            }`}
          >
            {voiceOn ? '🔊' : '🔈'}
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            title="设置"
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--glass-brd)] text-[var(--muted)] opacity-70 active:scale-95"
          >
            ⚙
          </button>
        </div>
      </div>

      {error && (
        <div className="absolute inset-x-4 top-14 z-20 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
          {error}
        </div>
      )}

      {logOpen && <Backlog messages={messages} onClose={() => setLogOpen(false)} onClear={clearMemory} />}
      {settingsOpen && (
        <Settings
          customPersonas={customPersonas}
          onAdd={addCustom}
          onDelete={deleteCustom}
          onClose={() => setSettingsOpen(false)}
          readParens={readParens}
          onToggleReadParens={(v) => {
            setReadParens(v)
            localStorage.setItem('mb.readParens', v ? '1' : '0')
          }}
          keyMode={keyMode}
          onKeyMode={(m) => {
            setKeyMode(m)
            saveKeyMode(m)
          }}
          dsKey={dsKey}
          dashKey={dashKey}
          onDsKey={(v) => {
            setDsKey(v)
            saveUserKey('deepseek', v)
          }}
          onDashKey={(v) => {
            setDashKey(v)
            saveUserKey('dashscope', v)
          }}
        />
      )}

      <div
        className={`transition-all duration-300 ${
          boxHidden ? 'pointer-events-none translate-y-6 opacity-0' : 'opacity-100'
        }`}
      >
        <DialogueBox
          persona={persona}
          text={boxText}
          live={busy}
          choices={choices}
          canRegen={canRegen}
          busy={busy}
          storyMode={storyMode}
          currentDrinkId={drink?.id}
          onPick={(c) => runTurn(c)}
          onSend={(t) => runTurn(t)}
          onOrder={(d) =>
            runTurn(
              d.mood === 'story' ? '（我想续写一段剧情，你陪我）' : `（我点了一杯「${d.name}」）`,
              d,
            )
          }
          onRegen={regenerate}
          onOpenLog={() => setLogOpen(true)}
          onHide={() => setBoxHidden(true)}
          onSpeak={() => playLine(lastAssistant?.content ?? '')}
        />
      </div>

      {boxHidden && (
        <button
          onClick={() => setBoxHidden(false)}
          className="glass absolute bottom-5 right-4 z-10 rounded-full border border-[var(--glass-brd)] px-4 py-2.5 text-sm text-[var(--amber-soft)] active:scale-95"
        >
          💬 显示对话
        </button>
      )}
    </div>
  )
}

function fromStory(acc: string): { content: string; options: string[] } {
  const p = parseStory(acc)
  return { content: p.narrative || acc, options: p.options }
}
