// 生成「下载版」：一个自包含的 index.html，双击即可游玩（自带 key 模式，无需服务器）。
// 立绘(WebP)、JS、CSS 全部内嵌进这一个 HTML 文件里：
//   - 手机上也只需发这 1 个文件，不用随附 portraits 文件夹（file:// 下手机浏览器常读不到兄弟文件）。
// 用法：npm run build:portable
//   → release/midnight-bar/index.html（+使用说明.txt）、release/midnight-bar-portable.zip、release/星月酒馆.html
import { build } from 'vite'
import { readFileSync, writeFileSync, rmSync, existsSync, readdirSync, copyFileSync } from 'node:fs'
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

const htmlPath = join(outDir, 'index.html')
let html = readFileSync(htmlPath, 'utf8')

// 1) 立绘 WebP → data URI，注入 window.__MB_PORTRAITS__（mood.ts 的 portraitUrl 会优先用它）。
const portraitsDir = join(outDir, 'portraits')
const webps = existsSync(portraitsDir) ? readdirSync(portraitsDir).filter((f) => f.endsWith('.webp')) : []
if (webps.length === 0) throw new Error('没找到 portraits/*.webp，请先用 ComfyUI python 跑 scripts/to_webp.py 生成 WebP')
const map = {}
for (const f of webps) {
  const name = f.replace(/\.webp$/, '')
  const b64 = readFileSync(join(portraitsDir, f)).toString('base64')
  map[name] = `data:image/webp;base64,${b64}`
}
// base64 里不含 < / 等字符，放进 classic script 是安全的；classic script 会在 deferred module 之前执行。
const portraitsTag = `<script>window.__MB_PORTRAITS__=${JSON.stringify(map)}</script>`
html = html.replace('</head>', `${portraitsTag}</head>`)

// 2) Chrome 不允许 file:// 页面加载外部 module 脚本 → 把 JS/CSS 内嵌进 index.html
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

// 3) 把剩下的外部引用也去掉/内嵌，做到真正单文件（避免 file:// 下的 404 请求）
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '') // PWA 清单双击用不上
html = html.replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
const favSvg = join(outDir, 'favicon.svg')
if (existsSync(favSvg)) {
  const b64 = readFileSync(favSvg).toString('base64')
  html = html.replace(/href="\.\/favicon\.svg"/, `href="data:image/svg+xml;base64,${b64}"`)
}
writeFileSync(htmlPath, html)

// 4) 清理 outDir：单文件版只留 index.html（+使用说明），其余打包产物/图标/立绘都删掉
for (const p of inlined) rmSync(join(outDir, p), { force: true })
for (const f of ['sw.js', 'manifest.webmanifest', 'favicon.svg', 'apple-touch-icon.png']) {
  rmSync(join(outDir, f), { force: true })
}
for (const f of existsSync(outDir) ? readdirSync(outDir) : []) {
  if (/^icon.*\.(png|svg)$/.test(f) || /^icons\.svg$/.test(f)) rmSync(join(outDir, f), { force: true })
}
rmSync(portraitsDir, { recursive: true, force: true }) // 立绘已内嵌，不再需要文件夹
const assetsDir = join(outDir, 'assets')
if (existsSync(assetsDir) && readdirSync(assetsDir).length === 0) rmSync(assetsDir, { recursive: true })

writeFileSync(
  join(outDir, '使用说明.txt'),
  [
    '星月酒馆 · 下载版（单文件）',
    '',
    '1. 这是一个独立的 index.html，立绘和程序都在里面，不需要别的文件夹。',
    '   手机上也只需把这一个文件发过去（微信/QQ 发文件、或存到「文件」里）再打开即可。',
    '2. 电脑用 Chrome 或 Edge 打开；手机用自带浏览器或 Chrome 打开这个 HTML。',
    '3. 第一次打开会弹出设置：填入你自己的 DeepSeek key（聊天用），百炼 key 选填（语音用）。',
    '   DeepSeek key：https://platform.deepseek.com',
    '   百炼 key：https://bailian.console.aliyun.com',
    '4. key 只保存在你这台设备的浏览器里，不会上传。国内可直接使用，不用翻墙。',
    '',
    '开源地址：https://github.com/1oOvOo1/midnight-bar',
    '',
  ].join('\r\n'),
)

if (inlined.length === 0) throw new Error('没找到要内嵌的 JS/CSS，index.html 结构可能变了')
const htmlKB = Math.round(readFileSync(htmlPath).length / 1024)
console.log(`inlined JS/CSS: ${inlined.join(', ')}`)
console.log(`inlined portraits: ${webps.length} 张；单文件 index.html = ${htmlKB}KB`)

// 5) 额外产出一个带名字的单文件，方便直接分发 / 上传 Release
const single = join(root, 'release', '星月酒馆.html')
copyFileSync(htmlPath, single)
console.log('single file:', single)

// 打 zip（Windows 自带 Compress-Archive）
const zip = join(root, 'release', 'midnight-bar-portable.zip')
rmSync(zip, { force: true })
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${outDir}' -DestinationPath '${zip}'`], {
  stdio: 'inherit',
})
console.log('zip:', zip)
