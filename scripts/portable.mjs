// 生成「下载版」：解压后双击 index.html 即可游玩（自带 key 模式，无需服务器）。
// 用法：npm run build:portable  → release/midnight-bar/ 与 release/midnight-bar-portable.zip
import { build } from 'vite'
import { readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const root = resolve(import.meta.dirname, '..')
const outDir = join(root, 'release', 'midnight-bar')

await build({
  root,
  mode: 'portable',
  base: './',
  logLevel: 'warn',
  build: { outDir, emptyOutDir: true },
})

// Chrome 不允许 file:// 页面加载外部 module 脚本 → 把 JS/CSS 内嵌进 index.html
const htmlPath = join(outDir, 'index.html')
let html = readFileSync(htmlPath, 'utf8')
const inlined = []

html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/g, (_, p) => {
  inlined.push(p)
  const js = readFileSync(join(outDir, p), 'utf8').replace(/<\/script/gi, '<\\/script')
  return `<script type="module">${js}</script>`
})
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g, (_, p) => {
  inlined.push(p)
  return `<style>${readFileSync(join(outDir, p), 'utf8')}</style>`
})
// 双击打开用不上 PWA 清单（还会在控制台报跨域错），去掉
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '')
writeFileSync(htmlPath, html)

for (const p of inlined) rmSync(join(outDir, p))
for (const f of ['sw.js', 'manifest.webmanifest']) rmSync(join(outDir, f), { force: true })
const assetsDir = join(outDir, 'assets')
if (existsSync(assetsDir) && readdirSync(assetsDir).length === 0) rmSync(assetsDir, { recursive: true })

writeFileSync(
  join(outDir, '使用说明.txt'),
  [
    '深夜小酒馆 · 下载版',
    '',
    '1. 解压整个文件夹（别只拿出 index.html，立绘在 portraits 文件夹里）。',
    '2. 用 Chrome 或 Edge 双击打开 index.html。',
    '3. 第一次打开会弹出设置：填入你自己的 DeepSeek key（聊天用），百炼 key 选填（语音用）。',
    '   DeepSeek key：https://platform.deepseek.com',
    '   百炼 key：https://bailian.console.aliyun.com',
    '4. key 只保存在你这台电脑的浏览器里，不会上传。国内可直接使用，不用翻墙。',
    '',
    '开源地址：https://github.com/1oOvOo1/midnight-bar',
    '',
  ].join('\r\n'),
)

if (inlined.length === 0) throw new Error('没找到要内嵌的 JS/CSS，index.html 结构可能变了')
console.log('inlined:', inlined.join(', '))

// 打 zip（Windows 自带 Compress-Archive）
const zip = join(root, 'release', 'midnight-bar-portable.zip')
rmSync(zip, { force: true })
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${outDir}' -DestinationPath '${zip}'`], {
  stdio: 'inherit',
})
console.log('zip:', zip)
