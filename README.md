# 星月酒馆 · Starmoon Tavern

> 一间只在深夜营业的小酒馆。推门进去，调酒师已经把灯给你留着了。

第一人称「视觉小说（galgame）式」的 AI 陪伴网页应用：满屏立绘 + 底部 ADV 对话框，
和三位「AI 娘」调酒师聊聊天、诉诉苦，或者点一杯「假如」续写一段只属于你的剧情。

移动端优先，可「添加到主屏幕」当 app 用。**key 只存你自己的浏览器，不上传任何服务器。**

## 📥 下载即玩（不用装任何东西）
1. 到 [**Releases 页面**](https://github.com/1oOvOo1/midnight-bar/releases/latest) 下载 `midnight-bar-portable.zip`
2. 解压整个文件夹，用 **Chrome / Edge** 双击打开 `index.html`
3. 第一次打开会弹出设置，填入你自己的 [DeepSeek key](https://platform.deepseek.com)（聊天用），[百炼 key](https://bailian.console.aliyun.com) 选填（语音用）

下载版只有「自带 key」模式，国内直连、不用翻墙；key 只存在你电脑的浏览器里。

## ✨ 特色
- **三位调酒师**（AI 娘拟人立绘）：小鲸（温柔治愈）、小克（毒舌损友）、白龙（话少神秘），各有人设、开场白、招牌酒与音色。
- **第一人称 VN 布局**：立绘铺满 + ADV 对话框，不是聊天气泡。
- **情绪立绘**：调酒师回复带隐藏情绪标记，前端解析后自动切平和/开心/认真三张表情。
- **故事续写**：点「来杯假如」，用 A/B/C 分支 + 自由输入续写一个剧情节点。
- **语音**：阿里云百炼 Qwen-TTS 朗读（可开关；默认跳过括号里的动作描写，可在设置里开）。
- **长期记忆**：每位调酒师的对话存在本机，刷新/换回都记得。
- **自定义调酒师**：自己起名字、写人设、传立绘。
- **PWA**：手机「添加到主屏幕」即全屏 app。

## 🔑 两种 key 模式
进入设置 ⚙ → 「API Key」：
- **演示版（默认）**：用公用额度（经服务端代理，有限额）。开箱即玩，不用自己准备 key。
- **自带 key**：填自己的 DeepSeek key（聊天）/ 百炼 key（选填·语音），浏览器**直连国产 API**。
  无限畅聊、保护隐私，且**国内免翻墙**（两家 API 国内可直连且已放开 CORS）。key 只存本机 localStorage。

> DeepSeek key：<https://platform.deepseek.com> · 百炼 key：<https://bailian.console.aliyun.com>

## 🧩 技术栈
Vite + React + TypeScript + Tailwind v4。聊天 = DeepSeek（流式）；语音 = 阿里云百炼 Qwen-TTS。

## 🚀 本地运行
```bash
npm install
npm run dev
```
打开 <http://localhost:5173>。两种方式提供 key：
1. **自带 key（最简单）**：直接在设置里填，无需任何配置文件。
2. **演示版（走本地代理）**：在项目根建 `.env.local`，开发代理会注入：
   ```
   DEEPSEEK_API_KEY=sk-你的deepseekkey
   DASHSCOPE_API_KEY=sk-你的百炼key
   ```
   （`.env.local` 已在 `.gitignore` 中，不会被提交。）

## 📱 安装成 app（PWA）
手机浏览器打开站点 →「添加到主屏幕」。即得全屏启动、带图标的 app。

## ☁️ 部署
纯前端 + 两个无密钥可退休的代理函数。详见 [`部署说明.md`](部署说明.md)（含 Vercel 步骤与注意事项）。
`npm run build` 产出 `dist/`，静态托管即可；自带 key 模式无需任何后端。

打下载版：`npm run build:portable` → `release/midnight-bar-portable.zip`（JS/CSS 内嵌进 index.html，可直接双击打开）。

## ⚖️ 合规与声明
- 调酒师为 **AI 虚拟拟人形象**，非现实人物/IP。
- 系统提示词内置底线：不劝酒、不美化酗酒；不涉黄暴擦边；察觉强烈负面/自伤倾向时温和安抚并建议求助现实中信任的人或心理援助热线；续写仅基于用户自带设定。
- 本项目仅供学习与比赛演示，使用第三方模型需遵守各自服务条款。

## 🗺️ 路线图
- 微信小程序落地（Taro / uni-app 重写，需 ICP 备案与 AIGC 资质）。
- 三人更多立绘与提示词打磨、固定背景 + 透明抠图立绘。
- 「假如」故事线的存档与回放。

## 📄 License
[MIT](LICENSE)

