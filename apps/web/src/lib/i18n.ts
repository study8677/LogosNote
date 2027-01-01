// i18n translations for LogosNote

export type Locale = "zh" | "en";

export interface Translations {
    // Header
    appName: string;
    noteCount: (count: number) => string;
    aiOnline: string;
    aiOffline: string;
    checking: string;
    settings: string;

    // Capture
    placeholder: string;
    saveShortcut: string;
    markdownSupport: string;
    aiAutoTitle: string;
    save: string;
    saving: string;

    // Timeline
    noNotes: string;
    noNotesHint: string;
    delete: string;
    deleteNote: (number: number, context: string) => string;
    untitledNote: string;
    justNow: string;
    minutesAgo: (mins: number) => string;
    hoursAgo: (hours: number) => string;

    // Settings
    settingsTitle: string;
    language: string;
    languageDesc: string;
    aiProvider: string;
    aiProviderDesc: string;
    ollamaUrl: string;
    ollamaModel: string;
    openaiKey: string;
    openaiModel: string;
    close: string;
    testConnection: string;
    connectionSuccess: string;
    connectionFailed: string;
}

export const translations: Record<Locale, Translations> = {
    zh: {
        // Header
        appName: "LogosNote",
        noteCount: (count) => `${count} 条笔记`,
        aiOnline: "🟢 AI",
        aiOffline: "⚪ AI 离线",
        checking: "检测中...",
        settings: "设置",

        // Capture
        placeholder: "随手记点什么...",
        saveShortcut: "⌘ + Enter 保存",
        markdownSupport: "支持 Markdown",
        aiAutoTitle: "✨ AI 自动生成标题",
        save: "保存",
        saving: "保存中...",

        // Timeline
        noNotes: "还没有笔记",
        noNotesHint: "在上方输入框开始记录你的想法",
        delete: "删除",
        deleteNote: (number, context) => `删除第 ${number} 条笔记：${context}`,
        untitledNote: "无标题笔记",
        justNow: "刚刚",
        minutesAgo: (mins) => `${mins} 分钟前`,
        hoursAgo: (hours) => `${hours} 小时前`,

        // Settings
        settingsTitle: "设置",
        language: "语言",
        languageDesc: "选择界面语言",
        aiProvider: "AI 提供商",
        aiProviderDesc: "选择用于生成标题的 AI 服务",
        ollamaUrl: "Ollama 服务地址",
        ollamaModel: "Ollama 模型",
        openaiKey: "OpenAI API Key",
        openaiModel: "OpenAI 模型",
        close: "关闭",
        testConnection: "测试连接",
        connectionSuccess: "连接成功",
        connectionFailed: "连接失败",
    },
    en: {
        // Header
        appName: "LogosNote",
        noteCount: (count) => `${count} note${count !== 1 ? "s" : ""}`,
        aiOnline: "🟢 AI",
        aiOffline: "⚪ AI Offline",
        checking: "Checking...",
        settings: "Settings",

        // Capture
        placeholder: "Jot down something...",
        saveShortcut: "⌘ + Enter to save",
        markdownSupport: "Markdown supported",
        aiAutoTitle: "✨ AI auto-generates title",
        save: "Save",
        saving: "Saving...",

        // Timeline
        noNotes: "No notes yet",
        noNotesHint: "Start writing in the input above",
        delete: "Delete",
        deleteNote: (number, context) => `Delete note ${number}: ${context}`,
        untitledNote: "Untitled note",
        justNow: "Just now",
        minutesAgo: (mins) => `${mins} min${mins !== 1 ? "s" : ""} ago`,
        hoursAgo: (hours) => `${hours} hour${hours !== 1 ? "s" : ""} ago`,

        // Settings
        settingsTitle: "Settings",
        language: "Language",
        languageDesc: "Choose interface language",
        aiProvider: "AI Provider",
        aiProviderDesc: "Select AI service for title generation",
        ollamaUrl: "Ollama URL",
        ollamaModel: "Ollama Model",
        openaiKey: "OpenAI API Key",
        openaiModel: "OpenAI Model",
        close: "Close",
        testConnection: "Test Connection",
        connectionSuccess: "Connected",
        connectionFailed: "Connection failed",
    },
};

export function getTranslations(locale: Locale): Translations {
    return translations[locale];
}
