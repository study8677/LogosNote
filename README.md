<div align="center">

# 🧠 LogosNote

### *你的 AI 外脑，随手记，自动整理*

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-orange)](https://tauri.app/)
[![Ollama](https://img.shields.io/badge/Ollama-Local%20AI-green)](https://ollama.ai/)

[English](README_EN.md) | [功能演示](#-功能演示) | [快速开始](#-快速开始)

</div>

---

## ✨ 核心理念

> **"随手记，不用管"** — 用户只需记录原始想法，AI 自动整理

| 传统笔记 | LogosNote |
|:---:|:---:|
| 📁 选笔记本、打标签 | ✍️ 随手丢进去 |
| ✏️ 手动排版分类 | 🤖 **AI 自动标题 + 分组** |
| 🔍 翻找搜索 | 💬 **直接问 AI** |

---

## 🎬 功能演示

![LogosNote Demo](docs/demo.webp)

---

## 🚀 核心功能

### 📝 多模态输入
- **文字** — 极简输入框，`⌘+Enter` 快捷保存
- **语音** — 🎤 一键录音转文字
- **图片** — 🖼️ AI 自动识别描述

### 🤖 AI 加持
- **智能标题** — 自动生成，无需手动命名
- **智能分组** — 相似笔记自动聚类
- **问答对话** — 向你的知识库提问 (RAG)

### 📊 四大视图

| 📅 时间线 | 📊 智能分组 | 🔍 搜索 | 💬 问答 |
|:---:|:---:|:---:|:---:|
| 按日期浏览 | AI 自动聚类 | TF-IDF 语义 | RAG 检索增强 |

### ⚙️ 高级特性
- 🔄 **多设备同步** — CRDT (Yjs + IndexedDB)
- � **PWA 支持** — 可安装到桌面，离线可用
- 🔍 **向量搜索** — TF-IDF 语义搜索
- 🧩 **插件系统** — 可扩展的钩子架构

---

## 📦 快速开始

### 前置条件
- Node.js 18+
- [Ollama](https://ollama.ai/) (推荐，用于本地 AI)

### 安装运行

```bash
git clone https://github.com/yourname/logosnote.git
cd logosnote/apps/web
npm install
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000) 🎉

### 离线 Web 测试（贡献者）

在仓库根目录安装依赖后，运行现有的 Node 测试（不启动应用、不调用 AI 服务，也不使用真实笔记）：

```bash
npm ci
cd apps/web
npm test
```

已在 Linux 上验证 Node.js 22.24.0 和 24.24.0；测试直接导入 TypeScript 文件，因此不要假设较旧 Node 版本也能运行。命令自动发现 `tests/*.test.mjs`，没有匹配文件时会报错退出。离线测试不等同于完整生产构建（`npm run build`）。

### 启用 AI (可选)

```bash
brew install ollama
ollama serve
ollama pull qwen2.5:3b
```

### 📱 手机局域网访问 (PWA)

1. 确保手机和电脑在同一 WiFi
2. 查看电脑 IP (如 `192.168.1.x`)
3. 运行服务：
   ```bash
   npm run build
   npm run start:lan
   ```
4. 手机访问 `http://电脑IP:3000`
5. iOS Safari: 点击分享 -> "添加到主屏幕"

### 构建桌面应用

```bash
npm run tauri:build
```

---

## 🛠️ 技术栈

| 层级 | 技术 |
|---|---|
| **前端** | Next.js 16, TypeScript |
| **桌面** | Tauri 2 |
| **存储** | localStorage / IndexedDB |
| **AI** | Ollama / OpenAI API |
| **同步** | Yjs (CRDT) |

---

## 📁 项目结构

```
apps/web/src/
├── app/page.tsx          # 主页面
├── lib/
│   ├── settings.ts       # 设置管理
│   ├── notes.ts          # 笔记存储
│   ├── ai.ts             # AI 功能
│   ├── sync.ts           # CRDT 同步
│   ├── search.ts         # 向量搜索
│   └── plugins.ts        # 插件系统
└── components/
```

---

## 📄 License

MIT © 2026

---

<div align="center">

**Made with ❤️ for your second brain**

⭐ 如果觉得有用，请给个 Star！

</div>
