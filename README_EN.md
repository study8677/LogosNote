<div align="center">

# 🧠 LogosNote

### *Your AI-Powered External Brain*

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-orange)](https://tauri.app/)
[![Ollama](https://img.shields.io/badge/Ollama-Local%20AI-green)](https://ollama.ai/)

[中文](README.md) | [Features](#-features) | [Quick Start](#-quick-start)

</div>

---

## ✨ Philosophy

> **"Drop it and forget it"** — Just capture your thoughts, AI handles the rest.

| Traditional Notes | LogosNote |
|:---:|:---:|
| 📁 Choose notebook, add tags | ✍️ Just drop it in |
| ✏️ Manual formatting | 🤖 **AI auto-titles & groups** |
| 🔍 Browse & search | 💬 **Ask AI directly** |

---

## 🎬 Demo

![LogosNote Demo](docs/demo.webp)

---

## 🚀 Features

### 📝 Multi-Modal Input
- **Text** — Minimal input, `⌘+Enter` to save
- **Voice**: 🎤 Record a voice memo in one click. The audio is saved with a timestamp and can be played back in the note. Automatic transcription is not part of this flow yet.
- **Image** — 🖼️ AI auto-describes images

### 🤖 AI-Powered
- **Smart Titles** — Auto-generated, no manual naming
- **Smart Grouping** — Automatic note clustering
- **Q&A Chat** — Ask questions about your notes (RAG)

### 📊 Four Views

| 📅 Timeline | 📊 Groups | 🔍 Search | 💬 Ask |
|:---:|:---:|:---:|:---:|
| Browse by date | AI clustering | TF-IDF semantic | RAG retrieval |

### ⚙️ Advanced Features
- 🔄 **Multi-Device Sync** — CRDT (Yjs + IndexedDB)
- 📱 **PWA Support** — Installable, works offline
- 🔍 **Vector Search** — TF-IDF semantic search
- 🧩 **Plugin System** — Extensible hook architecture

---

## 📦 Quick Start

### Prerequisites
- Node.js 18+
- [Ollama](https://ollama.ai/) (recommended for local AI)

### Install & Run

```bash
git clone https://github.com/yourname/logosnote.git
cd logosnote/apps/web
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) 🎉

### Enable AI (Optional)

```bash
brew install ollama
ollama serve
ollama pull qwen2.5:3b
```

### Build Desktop App

```bash
npm run tauri:build
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16, TypeScript |
| **Desktop** | Tauri 2 |
| **Storage** | localStorage / IndexedDB |
| **AI** | Ollama / OpenAI API |
| **Sync** | Yjs (CRDT) |

---

## 📁 Project Structure

```
apps/web/src/
├── app/page.tsx          # Main page
├── lib/
│   ├── settings.ts       # Settings
│   ├── notes.ts          # Note storage
│   ├── ai.ts             # AI features
│   ├── sync.ts           # CRDT sync
│   ├── search.ts         # Vector search
│   └── plugins.ts        # Plugin system
└── components/
```

---

## 📄 License

MIT © 2026

---

<div align="center">

**Made with ❤️ for your second brain**

⭐ Star this repo if you find it useful!

</div>
