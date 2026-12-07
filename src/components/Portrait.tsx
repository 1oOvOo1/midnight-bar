import type { Persona } from '../types'
import { portraitUrl } from '../mood'

/** 立绘舞台：展示当前调酒师的立绘，底部渐隐融进酒馆 */
export function Portrait({ persona }: { persona: Persona }) {
  return (
    <div className="relative h-52 shrink-0 overflow-hidden">
      <img
        key={persona.id}
        src={persona.portrait ?? portraitUrl(persona.id)}
        alt={persona.name}
        className="rise h-full w-full object-cover object-[center_18%]"
      />
      {/* 暖光 + 底部渐隐 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(70% 60% at 50% 25%, ${persona.accent}22, transparent 70%), linear-gradient(180deg, transparent 45%, var(--bar-1) 96%)`,
        }}
      />
      <div className="absolute bottom-2 left-4">
        <div className="text-lg font-medium tracking-wide text-[var(--cream)] drop-shadow-lg">
          {persona.name}
        </div>
        <div className="text-xs text-[var(--muted)]">{persona.tagline}</div>
      </div>
    </div>
  )
}
