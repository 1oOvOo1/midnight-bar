import { useState } from 'react'
import { exportSave, importSave } from '../storage'
import type { Persona } from '../types'
import type { KeyMode } from '../keys'
import { PORTABLE } from '../keys'

function SwitchRow({ title, desc, on, onChange }: { title: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--glass-brd)] p-3">
      <span className="flex-1 text-sm">
        {title}
        <span className="mt-0.5 block text-xs text-[var(--faint)]">{desc}</span>
      </span>
      <button
        role="switch"
        aria-checked={on}
        aria-label={title}
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-[var(--amber)]' : 'bg-white/15'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}

interface Props {
  customPersonas: Persona[]
  onAdd: (p: Persona) => void
  onDelete: (id: string) => void
  onClose: () => void
  autoRead: boolean
  onAutoRead: (v: boolean) => void
  hqChat: boolean
  onHqChat: (v: boolean) => void
  readParens: boolean
  onToggleReadParens: (v: boolean) => void
  keyMode: KeyMode
  onKeyMode: (m: KeyMode) => void
  dsKey: string
  dashKey: string
  onDsKey: (v: string) => void
  onDashKey: (v: string) => void
}

export function Settings({
  customPersonas,
  onAdd,
  onDelete,
  onClose,
  autoRead,
  onAutoRead,
  hqChat,
  onHqChat,
  readParens,
  onToggleReadParens,
  keyMode,
  onKeyMode,
  dsKey,
  dashKey,
  onDsKey,
  onDashKey,
}: Props) {
  const [name, setName] = useState('')
  const [system, setSystem] = useState('')
  const [opening, setOpening] = useState('')
  const [accent, setAccent] = useState('#9b8cff')
  const [portrait, setPortrait] = useState('')

  const pickImage = (f?: File) => {
    if (!f) return
    const rd = new FileReader()
    rd.onload = () => setPortrait(rd.result as string)
    rd.readAsDataURL(f)
  }

  const add = () => {
    if (!name.trim() || !system.trim() || !portrait) {
      alert('名字、人设、立绘都要填哦')
      return
    }
    onAdd({
      id: 'custom-' + Date.now().toString(36),
      name: name.trim(),
      tagline: '自定义调酒师',
      accent,
      signature: '自定义',
      opening: opening.trim() || '（看了你一眼）来了，想聊点什么？',
      system: system.trim(),
      portrait,
      custom: true,
    })
    setName(''); setSystem(''); setOpening(''); setPortrait('')
  }

  const doExport = () => {
    const blob = new Blob([exportSave()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'midnight-bar-存档.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const doImport = (f?: File) => {
    if (!f) return
    const rd = new FileReader()
    rd.onload = () => {
      if (importSave(rd.result as string)) location.reload()
      else alert('存档文件读不了，可能坏了')
    }
    rd.readAsText(f)
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-[rgba(12,8,6,0.96)] backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[var(--glass-brd)] px-4 py-3">
        <span className="text-sm tracking-widest text-[var(--amber-soft)]">设置</span>
        <button onClick={onClose} className="text-sm text-[var(--muted)] active:scale-95">关闭 ✕</button>
      </div>

      <div className="scroll-thin flex-1 space-y-5 overflow-y-auto px-4 py-4 text-[var(--cream)]">
        <section>
          <div className="mb-2 text-sm text-[var(--amber-soft)]">API Key</div>
          {PORTABLE ? (
            <p className="mb-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-[var(--amber-soft)]">
              这是下载版，需要填你自己的 key 才能聊天。填好后关闭设置就能开始。
            </p>
          ) : (
          <div className="mb-2 flex gap-1 rounded-xl border border-[var(--glass-brd)] p-1">
            {(['demo', 'byo'] as const).map((m) => (
              <button
                key={m}
                onClick={() => onKeyMode(m)}
                className={`flex-1 rounded-lg py-1.5 text-sm active:scale-[0.99] ${
                  keyMode === m ? 'bg-[var(--amber)] text-[#1a1310]' : 'text-[var(--muted)]'
                }`}
              >
                {m === 'demo' ? '演示版' : '自带 key'}
              </button>
            ))}
          </div>
          )}
          {keyMode === 'demo' ? (
            <p className="text-xs text-[var(--faint)]">
              用公用额度，有限制、可能偶尔忙。想无限畅聊、保护隐私，就切到「自带 key」填自己的。
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[var(--faint)]">
                key 只存在你这台设备的浏览器里，不上传任何服务器，直接连 DeepSeek / 百炼（国内可直连，不用翻墙）。
              </p>
              <input
                value={dsKey}
                onChange={(e) => onDsKey(e.target.value)}
                placeholder="DeepSeek key（聊天用，sk- 开头）"
                className="w-full rounded-lg border border-[var(--glass-brd)] bg-[var(--bar-2)] px-3 py-2 text-sm outline-none"
              />
              <input
                value={dashKey}
                onChange={(e) => onDashKey(e.target.value)}
                placeholder="百炼 key（语音用，选填，sk- 开头）"
                className="w-full rounded-lg border border-[var(--glass-brd)] bg-[var(--bar-2)] px-3 py-2 text-sm outline-none"
              />
              <p className="text-xs text-[var(--faint)]">
                DeepSeek key：platform.deepseek.com · 百炼 key：bailian.console.aliyun.com
              </p>
            </div>
          )}
        </section>

        <section>
          <div className="mb-2 text-sm text-[var(--amber-soft)]">语音朗读</div>
          <div className="space-y-2">
            <SwitchRow
              title="调酒师回复后自动朗读一遍"
              desc="默认关闭。打开后每条新回复说完就自动念一遍；关闭时也可以点对话框里的「🔊 读」手动听。和顶栏的 🔈 是同一个开关。"
              on={autoRead}
              onChange={onAutoRead}
            />
            <SwitchRow
              title="朗读括号里的动作描写"
              desc="默认关闭：念台词时跳过「（…）」这类动作/旁白。打开则连括号里的也念。"
              on={readParens}
              onChange={onToggleReadParens}
            />
          </div>
        </section>

        <section>
          <div className="mb-2 text-sm text-[var(--amber-soft)]">模型</div>
          <SwitchRow
            title="日常聊天也用高质量模型"
            desc="默认关闭。「来杯假如」续写故事总是用高质量模型（deepseek-v4-pro）；日常聊天默认用快速模型（deepseek-flash），一秒出字。打开后聊天也更有文采，但每句要先想 3~5 秒，也更费额度。"
            on={hqChat}
            onChange={onHqChat}
          />
        </section>

        <section>
          <div className="mb-2 text-sm text-[var(--amber-soft)]">自定义调酒师</div>
          {customPersonas.length > 0 && (
            <div className="mb-3 space-y-1.5">
              {customPersonas.map((p) => (
                <div key={p.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5">
                  <img src={p.portrait} alt={p.name} className="h-8 w-8 rounded-full object-cover object-top" />
                  <span className="flex-1 text-sm">{p.name}</span>
                  <button onClick={() => onDelete(p.id)} className="text-xs text-[var(--faint)] hover:text-red-300">删除</button>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-2 rounded-xl border border-[var(--glass-brd)] p-3">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="名字，如「阿澄」"
              className="w-full rounded-lg border border-[var(--glass-brd)] bg-[var(--bar-2)] px-3 py-2 text-sm outline-none" />
            <textarea value={system} onChange={(e) => setSystem(e.target.value)} rows={3}
              placeholder="人设 / 提示词：你是谁、什么性格、怎么说话…"
              className="w-full resize-none rounded-lg border border-[var(--glass-brd)] bg-[var(--bar-2)] px-3 py-2 text-sm outline-none" />
            <input value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="开场白（可留空）"
              className="w-full rounded-lg border border-[var(--glass-brd)] bg-[var(--bar-2)] px-3 py-2 text-sm outline-none" />
            <div className="flex items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <span className="text-[var(--muted)]">主题色</span>
                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-7 w-9 rounded" />
              </label>
              <label className="flex-1">
                <span className="mr-2 text-[var(--muted)]">立绘</span>
                <input type="file" accept="image/*" onChange={(e) => pickImage(e.target.files?.[0])} className="text-xs" />
              </label>
            </div>
            {portrait && <img src={portrait} alt="预览" className="h-20 w-20 rounded-lg object-cover object-top" />}
            <button onClick={add} className="w-full rounded-lg bg-[var(--amber)] py-2 text-sm font-medium text-[#1a1310] active:scale-[0.99]">
              添加这位调酒师
            </button>
          </div>
        </section>

        <section>
          <div className="mb-2 text-sm text-[var(--amber-soft)]">本地存档</div>
          <p className="mb-2 text-xs text-[var(--faint)]">对话和自定义角色都存在你本机浏览器。换设备或怕丢，就导出备份。</p>
          <div className="flex gap-2">
            <button onClick={doExport} className="flex-1 rounded-lg border border-[var(--glass-brd)] py-2 text-sm active:scale-95">导出存档</button>
            <label className="flex-1 cursor-pointer rounded-lg border border-[var(--glass-brd)] py-2 text-center text-sm active:scale-95">
              导入存档
              <input type="file" accept="application/json" onChange={(e) => doImport(e.target.files?.[0])} className="hidden" />
            </label>
          </div>
        </section>
      </div>
    </div>
  )
}
