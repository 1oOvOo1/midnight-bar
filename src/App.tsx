import { useEffect, useRef, useState } from 'react'
import { Scene } from './components/Scene'
import { DialogueBox } from './components/DialogueBox'
import { Backlog } from './components/Backlog'
import { streamChat } from './api'
import { PERSONAS, DRINKS, buildSystem } from './personas'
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
  loadDrinkId,
  saveDrinkId,
} from './storage'
import type { Drink, Message, Persona } from './types'

const MAX_SENT = 24
/** 点「来杯假如」时代玩家发的那句话，也用来定位一段续写从哪里开始 */
const STORY_START = '（我想续写一段剧情，你陪我）'
/** 「换个话题」时代玩家发的那句话 */
const NEW_TOPIC = '（我们换个话题吧）'
/** 故事续写总用高质量模型；日常聊天默认用快的 */
const MODEL_FAST = 'deepseek-flash'
const MODEL_HQ = 'deepseek-v4-pro'
/** 读回某位调酒师当前点着的酒（刷新后还在故事模式里） */
const drinkOf = (id: string) => DRINKS.find((d) => d.id === loadDrinkId(id))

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
  const [drink, setDrink] = useState<Drink | undefined>(() => drinkOf(initialId))
  const [emotion, setEmotion] = useState<Emotion>('calm')
  const [streaming, setStreaming] = useState('')
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  const [boxHidden, setBoxHidden] = useState(false)
  // 点酒后、回复期间用调酒立绘；其余时间用面对面聊天立绘
  const [mixing, setMixing] = useState(false)
  const mixStartRef = useRef(0)
  const mixTimerRef = useRef<number | undefined>(undefined)
  const MIX_MIN_MS = 2500 // 回复太快时，调酒立绘至少停留这么久
  function startMixing() {
    window.clearTimeout(mixTimerRef.current)
    mixStartRef.current = Date.now()
    setMixing(true)
  }
  function stopMixing(immediate = false) {
    window.clearTimeout(mixTimerRef.current)
    const wait = immediate ? 0 : Math.max(0, MIX_MIN_MS - (Date.now() - mixStartRef.current))
    mixTimerRef.current = window.setTimeout(() => setMixing(false), wait)
  }
  const [settingsOpen, setSettingsOpen] = useState(() => PORTABLE && !getUserKey('deepseek'))
  const [voiceOn, setVoiceOn] = useState(() => localStorage.getItem('mb.voice') === '1')
  // 朗读括号里的动作描写？默认关（不读）。设置里可开。
  const [readParens, setReadParens] = useState(() => localStorage.getItem('mb.readParens') === '1')
  // key 模式：演示版(走代理/我方key/限额) 或 自带key(直连国产API)
  const [keyMode, setKeyMode] = useState<KeyMode>(() => getKeyMode())
  const [dsKey, setDsKey] = useState(() => getUserKey('deepseek'))
  const [dashKey, setDashKey] = useState(() => getUserKey('dashscope'))
  // 日常聊天也用高质量模型？默认关（故事续写总是用高质量模型）
  const [hqChat, setHqChat] = useState(() => localStorage.getItem('mb.hqChat') === '1')
  const abortRef = useRef<AbortController | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const speechSeqRef = useRef(0)

  const busy = thinking || streaming !== ''
  const storyMode = drink?.mood === 'story'

  // 持久化：每次对话变化就存盘（长期记忆）
  useEffect(() => {
    saveConvo(personaId, messages)
  }, [messages, personaId])
  useEffect(() => {
    saveDrinkId(personaId, drink?.id)
  }, [drink, personaId])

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
      // 模型偶尔把整段回复都写进「思考过程」，正文是空的：自动重试一次
      for (let attempt = 0; attempt < 2; attempt++) {
      acc = ''
      setStreaming('')
      await streamChat({
        url: ep.url,
        authHeader: ep.authHeader,
        model: isStory || hqChat ? MODEL_HQ : MODEL_FAST,
        system: buildSystem(
          persona,
          isStory ? 'story' : 'chat',
          active,
          // 只有点单那一轮（含对它「换一条」）才提示写调酒
          /^（我点了一杯「/.test(history[history.length - 1]?.content ?? ''),
        ),
        messages: sinceTopic(history).slice(-MAX_SENT).map(toApiMessage),
        signal: ac.signal,
        onDelta: (d) => {
          acc += d
          const pm = parseMood(acc)
          if (pm.mood) setEmotion(pm.mood)
          const shown = liveStrip(acc)
          setStreaming(isStory ? parseStory(shown).narrative || shown : shown)
        },
      })
      if (parseMood(acc).rest.trim()) break
      }
      const pm = parseMood(acc)
      if (!pm.rest.trim()) {
        setError(`${persona.name}走神了，没说出话来。点「↻ 换一条」再试一次。`)
        return
      }
      if (pm.mood) setEmotion(pm.mood)
      let done: Message = isStory
        ? { role: 'assistant', ...fromStory(pm.rest) }
        : { role: 'assistant', content: pm.rest }
      if (pm.mood) done.mood = pm.mood
      // 故事已经开始（这段续写里之前出过选项）却漏了选项：给兜底按钮，别让玩家卡住
      if (isStory && !done.options?.length) {
        const start = history.map((m) => m.content).lastIndexOf(STORY_START)
        if (history.slice(start + 1).some((m) => m.role === 'assistant' && m.options?.length)) {
          done = { ...done, options: FALLBACK_OPTIONS }
        }
      }
      setMessages((m) => [...m, done])
      if (voiceOn) void playLine(done.content)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message)
    } finally {
      setStreaming('')
      setThinking(false)
      stopMixing()
      abortRef.current = null
    }
  }

  async function runTurn(userContent: string, ordered?: Drink) {
    if (busy) return
    const active = ordered ?? drink
    if (ordered) {
      setDrink(ordered)
      startMixing()
    }
    const history: Message[] = [...messages, { role: 'user', content: userContent }]
    setMessages(history)
    await generate(history, active)
  }

  async function regenerate() {
    if (busy) return
    // 上一次没回出话（最后一条是玩家的）：直接再答一次
    if (messages[messages.length - 1]?.role === 'user') {
      await generate(messages, drink)
      return
    }
    const idx = messages.map((m) => m.role).lastIndexOf('assistant')
    if (idx <= 0) return
    const history = messages.slice(0, idx)
    setMessages(history)
    await generate(history, drink)
  }

  /** 换个话题：结束当前故事/话题回到日常聊天，之前的内容不再发给模型（回顾里还在） */
  async function newTopic() {
    if (busy) return
    stopSpeech()
    setDrink(undefined)
    const history: Message[] = [...messages, { role: 'user', content: NEW_TOPIC, newTopic: true }]
    setMessages(history)
    await generate(history, undefined)
  }

  /** 回退：撤掉玩家最后一句和调酒师对它的回复，回到上一轮（含当时的选项和模式） */
  function undoLast() {
    if (busy) return
    const idx = messages.map((m) => m.role).lastIndexOf('user')
    if (idx < 0) return
    stopSpeech()
    const rest = messages.slice(0, idx)
    setMessages(rest)
    setDrink(drinkFromHistory(rest))
    setEmotion([...rest].reverse().find((m) => m.role === 'assistant')?.mood ?? 'calm')
    setError(null)
  }

  function switchPersona(id: string) {
    if (id === personaId || busy) return
    abortRef.current?.abort()
    stopSpeech()
    const p = personas.find((x) => x.id === id)!
    stopMixing(true)
    setPersonaId(id)
    setDrink(drinkOf(id))
    setEmotion('calm')
    setError(null)
    setMessages(loadConvo(id) ?? [{ role: 'assistant', content: p.opening }])
  }

  /** 停止当前语音，并作废还在合成中的那一句（合成完也不会再播） */
  function stopSpeech() {
    speechSeqRef.current++
    audioRef.current?.pause()
  }

  async function playLine(text: string) {
    const toSpeak = readParens ? text : stripForSpeech(text)
    if (!toSpeak.trim()) return
    const ep = resolveEndpoint('dashscope', keyMode, dashKey)
    if ('error' in ep) {
      setError('语音要用百炼 key。点 ⚙ 在「自带 key」里填百炼 key，或切回「演示版」。')
      return
    }
    const seq = ++speechSeqRef.current
    audioRef.current?.pause()
    const url = await synthSpeech(toSpeak, persona.voice ?? 'Cherry', ep)
    if (!url || seq !== speechSeqRef.current) return // 合成期间切了人或停了语音
    if (!audioRef.current) audioRef.current = new Audio()
    audioRef.current.src = url
    audioRef.current.play().catch(() => {})
  }

  function setAutoRead(v: boolean) {
    setVoiceOn(v)
    localStorage.setItem('mb.voice', v ? '1' : '0')
    if (!v) stopSpeech()
  }

  function toggleVoice() {
    setAutoRead(!voiceOn)
  }

  function clearMemory() {
    stopSpeech()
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
      stopSpeech()
      setPersonaId(PERSONAS[0].id)
      setDrink(drinkOf(PERSONAS[0].id))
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
  const canRegen =
    !busy && messages.length > 1 && (lastAssistant === messages[messages.length - 1] || messages[messages.length - 1]?.role === 'user')

  return (
    <div className="room relative mx-auto h-full max-w-md overflow-hidden">
      <Scene persona={persona} emotion={emotion} pose={mixing ? 'mix' : 'talk'} speaking={busy} />

      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-2.5">
        <span className="flex items-baseline gap-2 drop-shadow-lg">
          <span className="text-sm tracking-widest text-[var(--amber-soft)]">星月酒馆</span>
          <span className="text-[10px] text-[var(--muted)]">内容由 AI 生成</span>
        </span>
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
            title={voiceOn ? '自动朗读：开' : '自动朗读：关'}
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
          autoRead={voiceOn}
          onAutoRead={setAutoRead}
          hqChat={hqChat}
          onHqChat={(v) => {
            setHqChat(v)
            localStorage.setItem('mb.hqChat', v ? '1' : '0')
          }}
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
              d.mood === 'story' ? STORY_START : `（我点了一杯「${d.name}」）`,
              d,
            )
          }
          onRegen={regenerate}
          canUndo={!busy && messages.some((m) => m.role === 'user')}
          onUndo={undoLast}
          canNewTopic={!busy && messages[messages.length - 1]?.role === 'assistant' && !messages[messages.length - 2]?.newTopic && messages.length > 1}
          onNewTopic={newTopic}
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

/** 故事讲到一半模型漏了选项时的兜底按钮 */
const FALLBACK_OPTIONS = ['接着往下讲', '换一个走向']

/**
 * 发给模型的消息。选项和情绪存的时候被拆出去了（选项做成按钮、情绪用来切立绘），
 * 这里补回去，让模型在历史里一直看到「【情绪:X】正文 + [选项]」的完整格式，聊久了也不会丢。
 */
function toApiMessage(m: Message): { role: Message['role']; content: string } {
  if (m.role !== 'assistant') return { role: m.role, content: m.content }
  let content = m.mood ? `【情绪:${MOOD_ZH[m.mood]}】${m.content}` : m.content
  if (m.options?.length) {
    content += `\n\n[选项]\n${m.options.map((o, i) => `${'ABCD'[i] ?? i + 1}. ${o}`).join('\n')}`
  }
  return { role: m.role, content }
}

const MOOD_ZH = { calm: '平和', happy: '开心', serious: '认真' } as const

/** 只发最近一次「换个话题」或「开始续写」之后的内容（开新故事时别接着写旧故事） */
function sinceTopic(history: Message[]): Message[] {
  const i = history.map((m) => !!m.newTopic || (m.role === 'user' && m.content === STORY_START)).lastIndexOf(true)
  return i < 0 ? history : history.slice(i)
}

/** 从对话记录倒推当前点着的酒（回退时用）：遇到换话题就停 */
function drinkFromHistory(msgs: Message[]): Drink | undefined {
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i]
    if (m.newTopic) return undefined
    if (m.role !== 'user') continue
    if (m.content === STORY_START) return DRINKS.find((d) => d.mood === 'story')
    const name = m.content.match(/^（我点了一杯「(.+)」）$/)?.[1]
    if (name) return DRINKS.find((d) => d.name === name)
  }
  return undefined
}
