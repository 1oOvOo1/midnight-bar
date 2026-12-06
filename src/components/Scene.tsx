import { portraitSrc, type Emotion } from '../mood'
import type { Persona } from '../types'

/** 第一人称场景：当前调酒师立绘(按情绪切换+切换淡入)铺满画面。自定义角色用其 portrait */
export function Scene({
  persona,
  emotion,
  speaking,
}: {
  persona: Persona
  emotion: Emotion
  speaking: boolean
}) {
  const src = persona.portrait ?? portraitSrc(persona.id, emotion)
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        key={persona.id + emotion}
        src={src}
        alt={persona.name}
        onError={(e) => {
          const img = e.currentTarget
          if (!persona.portrait && !img.src.endsWith(`/portraits/${persona.id}.png`)) {
            img.src = `${import.meta.env.BASE_URL}portraits/${persona.id}.png`
          }
        }}
        className={`stage-img h-full w-full object-cover object-[center_12%] ${speaking ? 'talk' : ''}`}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(18,12,10,0.35) 0%, rgba(18,12,10,0) 22%, rgba(18,12,10,0.1) 45%, rgba(18,12,10,0.75) 72%, rgba(18,12,10,0.97) 100%)',
        }}
      />
    </div>
  )
}
