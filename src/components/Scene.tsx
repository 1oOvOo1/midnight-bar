import { useEffect } from 'react'
import { portraitSrc, type Emotion, type Pose } from '../mood'
import type { Persona } from '../types'

const EMOTIONS: Emotion[] = ['calm', 'happy', 'serious']

/** 第一人称场景：当前调酒师立绘(按姿态+情绪切换，切换淡入)铺满画面。自定义角色用其 portrait */
export function Scene({
  persona,
  emotion,
  pose,
  speaking,
}: {
  persona: Persona
  emotion: Emotion
  pose: Pose
  speaking: boolean
}) {
  // 预加载这位调酒师的全部立绘，切表情/姿态时不闪
  useEffect(() => {
    if (persona.portrait) return
    for (const p of ['talk', 'mix'] as const) for (const e of EMOTIONS) new Image().src = portraitSrc(persona.id, e, p)
  }, [persona.id, persona.portrait])

  const src = persona.portrait ?? portraitSrc(persona.id, emotion, pose)
  const fallback = `${import.meta.env.BASE_URL}portraits/${persona.id}.png`
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        key={persona.id + pose + emotion}
        src={src}
        alt={persona.name}
        onError={(e) => {
          // 缺图时退回该调酒师的基础立绘
          const img = e.currentTarget
          if (!persona.portrait && !img.src.endsWith(`/portraits/${persona.id}.png`)) img.src = fallback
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
