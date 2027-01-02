// Settings and configuration for LogosNote

export type AIProvider = "ollama" | "openai" | "none";

export interface Settings {
    locale: "zh" | "en";
    aiProvider: AIProvider;
    ollama: {
        url: string;
        model: string;
    };
    openai: {
        apiKey: string;
        model: string;
    };
}

const SETTINGS_KEY = "logosnote_settings";

export const defaultSettings: Settings = {
    locale: "zh",
    aiProvider: "ollama",
    ollama: {
        url: "http://localhost:11434",
        model: "qwen3:0.6b",
    },
    openai: {
        apiKey: "",
        model: "gpt-4o-mini",
    },
};

function syncDocumentLanguage(locale: Settings["locale"]): void {
    if (typeof document !== "undefined") {
        document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
    }
}

export function loadSettings(): Settings {
    if (typeof window === "undefined") return defaultSettings;
    const stored = localStorage.getItem(SETTINGS_KEY);
    let settings = defaultSettings;
    if (stored) {
        try {
            settings = { ...defaultSettings, ...JSON.parse(stored) };
        } catch {
            // Keep the default settings when stored JSON is invalid.
        }
    }
    syncDocumentLanguage(settings.locale);
    return settings;
}

export function saveSettings(settings: Settings): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    syncDocumentLanguage(settings.locale);
}

// AI Title Generation
export async function generateTitle(
    content: string,
    settings: Settings
): Promise<string> {
    const { aiProvider } = settings;

    if (aiProvider === "none") {
        return fallbackTitle(content);
    }

    try {
        if (aiProvider === "ollama") {
            return await generateTitleWithOllama(content, settings.ollama);
        } else if (aiProvider === "openai") {
            return await generateTitleWithOpenAI(content, settings.openai);
        }
    } catch (error) {
        console.warn("AI title generation failed:", error);
    }

    return fallbackTitle(content);
}

function fallbackTitle(content: string): string {
    const firstLine = content.split("\n")[0].trim();
    return firstLine.length <= 30 ? firstLine : firstLine.slice(0, 27) + "...";
}

async function generateTitleWithOllama(
    content: string,
    config: Settings["ollama"]
): Promise<string> {
    const shortContent = content.slice(0, 50);
    const response = await fetch(`${config.url}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: config.model,
            prompt: `将以下内容概括为5字标题：${shortContent}`,
            stream: false,
            options: {
                num_predict: 30,
                temperature: 0.1,
            },
        }),
    });

    if (!response.ok) throw new Error("Ollama API error");
    const data = await response.json();
    let title = data.response?.trim() || "";

    // Clean up: remove thinking tags, quotes, prefixes
    title = title
        .replace(/<think>[\s\S]*?<\/think>/g, "")
        .replace(/^["'`【「]|["'`】」]$/g, "")
        .replace(/^(标题|概括|答案|回答)[:：]\s*/i, "")
        .split("\n")[0]
        .trim()
        .slice(0, 20); // Limit to 20 chars

    // If title is too similar to content or empty, use fallback
    if (!title || title.length < 2 || content.startsWith(title)) {
        return fallbackTitle(content);
    }
    return title;
}

async function generateTitleWithOpenAI(
    content: string,
    config: Settings["openai"]
): Promise<string> {
    if (!config.apiKey) throw new Error("OpenAI API key not configured");

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
            model: config.model,
            messages: [
                {
                    role: "system",
                    content:
                        "You are a helpful assistant. Generate a short title (max 20 chars) for the given note. Reply with ONLY the title, nothing else.",
                },
                { role: "user", content },
            ],
            max_tokens: 50,
        }),
    });

    if (!response.ok) throw new Error("OpenAI API error");
    const data = await response.json();
    return (
        data.choices?.[0]?.message?.content?.trim().replace(/^["']|["']$/g, "") ||
        fallbackTitle(content)
    );
}

// Check AI provider status
export async function checkAIStatus(settings: Settings): Promise<boolean> {
    if (settings.aiProvider === "none") return false;

    try {
        if (settings.aiProvider === "ollama") {
            const response = await fetch(`${settings.ollama.url}/api/tags`);
            return response.ok;
        } else if (settings.aiProvider === "openai") {
            // Just check if key exists
            return !!settings.openai.apiKey;
        }
    } catch {
        return false;
    }
    return false;
}
