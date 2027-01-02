// AI features: embedding, RAG, image description

import type { Settings } from "./settings";
import type { Note } from "./notes";

// Generate embedding using Ollama
export async function generateEmbedding(
    text: string,
    settings: Settings
): Promise<number[] | null> {
    if (settings.aiProvider === "none") return null;

    try {
        if (settings.aiProvider === "ollama") {
            const response = await fetch(`${settings.ollama.url}/api/embeddings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: "nomic-embed-text",
                    prompt: text,
                }),
            });
            if (!response.ok) return null;
            const data = await response.json();
            return data.embedding || null;
        } else if (settings.aiProvider === "openai") {
            if (!settings.openai.apiKey) return null;
            const response = await fetch("https://api.openai.com/v1/embeddings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${settings.openai.apiKey}`,
                },
                body: JSON.stringify({
                    model: "text-embedding-3-small",
                    input: text,
                }),
            });
            if (!response.ok) return null;
            const data = await response.json();
            return data.data?.[0]?.embedding || null;
        }
    } catch (error) {
        console.warn("Embedding generation failed:", error);
    }
    return null;
}

// RAG: Answer question based on notes
export async function askMyBrain(
    question: string,
    relevantNotes: Note[],
    settings: Settings
): Promise<string> {
    if (settings.aiProvider === "none" || relevantNotes.length === 0) {
        return "请先启用 AI 功能并添加一些笔记。";
    }

    const context = relevantNotes
        .map((n) => `[${n.title || "无标题"}]\n${n.content}`)
        .join("\n\n---\n\n");

    const prompt = `你是一个个人知识库助手。基于以下笔记内容回答用户的问题。如果笔记中没有相关信息，请说明。

## 笔记内容
${context}

## 用户问题
${question}

## 回答`;

    try {
        if (settings.aiProvider === "ollama") {
            const response = await fetch(`${settings.ollama.url}/api/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: settings.ollama.model,
                    prompt,
                    stream: false,
                }),
            });
            if (!response.ok) throw new Error("Ollama API error");
            const data = await response.json();
            return data.response || "无法生成回答。";
        } else if (settings.aiProvider === "openai") {
            if (!settings.openai.apiKey) throw new Error("No API key");
            const response = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${settings.openai.apiKey}`,
                },
                body: JSON.stringify({
                    model: settings.openai.model,
                    messages: [
                        { role: "system", content: "你是一个个人知识库助手。" },
                        { role: "user", content: prompt },
                    ],
                    max_tokens: 1000,
                }),
            });
            if (!response.ok) throw new Error("OpenAI API error");
            const data = await response.json();
            return data.choices?.[0]?.message?.content || "无法生成回答。";
        }
    } catch (error) {
        console.error("RAG failed:", error);
        return "AI 服务暂时不可用，请稍后再试。";
    }
    return "无法生成回答。";
}

function imageDescriptionOrFallback(value: unknown): string {
    return typeof value === "string" && value.trim() ? value : "[图片]";
}

// Describe image using AI
export async function describeImage(
    imageBase64: string,
    settings: Settings
): Promise<string> {
    if (settings.aiProvider === "none") {
        return "[图片]";
    }

    try {
        if (settings.aiProvider === "ollama") {
            // Ollama with llava for image description
            const response = await fetch(`${settings.ollama.url}/api/generate`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model: "llava",
                    prompt: "详细描述这张图片的内容，用中文回答。",
                    images: [imageBase64],
                    stream: false,
                }),
            });
            if (!response.ok) return "[图片]";
            const data = await response.json();
            return imageDescriptionOrFallback(data.response);
        } else if (settings.aiProvider === "openai") {
            if (!settings.openai.apiKey) return "[图片]";
            const response = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${settings.openai.apiKey}`,
                },
                body: JSON.stringify({
                    model: "gpt-4o-mini",
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: "详细描述这张图片的内容，用中文回答。" },
                                { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
                            ],
                        },
                    ],
                    max_tokens: 500,
                }),
            });
            if (!response.ok) return "[图片]";
            const data = await response.json();
            return imageDescriptionOrFallback(data.choices?.[0]?.message?.content);
        }
    } catch (error) {
        console.warn("Image description failed:", error);
    }
    return "[图片]";
}

// Transcribe audio using Whisper (OpenAI) or local
export async function transcribeAudio(
    audioBlob: Blob,
    settings: Settings
): Promise<string> {
    if (settings.aiProvider !== "openai" || !settings.openai.apiKey) {
        // Fallback: use browser's SpeechRecognition
        return "";
    }

    try {
        const formData = new FormData();
        formData.append("file", audioBlob, "audio.webm");
        formData.append("model", "whisper-1");
        formData.append("language", "zh");

        const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${settings.openai.apiKey}`,
            },
            body: formData,
        });

        if (!response.ok) return "";
        const data = await response.json();
        return data.text || "";
    } catch (error) {
        console.warn("Transcription failed:", error);
        return "";
    }
}
