export interface ParsedStory {
  narrative: string
  options: string[]
}

/** 单独一行的「[选项]」标记（容忍 【】、冒号等写法） */
const MARKER = /(^|\n)[ \t]*[[【]?\s*选项\s*[\]】]?\s*[:：]?[ \t]*(?=\n|$)/
/** 一行形如 A. / B、/ 1) / ① 的选项 */
const OPT = /^\s*(?:[A-Za-z]|[①②③④⑤]|[1-5])\s*[.、)．:：-]\s*(.+?)\s*$/

/**
 * 把故事模式的回复拆成「叙事正文」+「分支选项」。
 * 找不到选项时 options 为空，正文原样返回（自由输入照常可用）。
 */
export function parseStory(text: string): ParsedStory {
  const t = text.replace(/\r/g, '')
  const m = t.match(MARKER)

  let head = t
  let tail = ''
  if (m && m.index !== undefined) {
    head = t.slice(0, m.index)
    tail = t.slice(m.index + m[0].length)
  } else {
    // 回退：从第一行"像选项"的地方切开
    const lines = t.split('\n')
    const start = lines.findIndex((l) => OPT.test(l))
    if (start >= 0) {
      head = lines.slice(0, start).join('\n')
      tail = lines.slice(start).join('\n')
    }
  }

  const options = tail
    .split('\n')
    .map((l) => l.match(OPT)?.[1]?.trim())
    .filter((x): x is string => !!x)
    .slice(0, 4)

  return { narrative: head.trim(), options }
}
