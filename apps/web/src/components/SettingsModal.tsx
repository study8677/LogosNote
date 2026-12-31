"use client";

import { useState } from "react";
import type { Settings, AIProvider } from "@/lib/settings";
import { nextSettingsDraft } from "@/lib/settings-draft";
import type { Translations, Locale } from "@/lib/i18n";

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    settings: Settings;
    onSave: (settings: Settings) => void;
    t: Translations;
}

export default function SettingsModal({
    isOpen,
    onClose,
    settings,
    onSave,
    t,
}: SettingsModalProps) {
    const [localSettings, setLocalSettings] = useState<Settings>(settings);
    const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "failed">("idle");
    const [wasOpen, setWasOpen] = useState(isOpen);

    // The parent keeps this component mounted while it is closed, so
    // reopening must start from the saved settings again. Otherwise a
    // discarded change (e.g. a locale switch closed without saving)
    // would still be shown. Adjusting state during render is the
    // React-recommended way to reset state when a prop changes.
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        const draft = nextSettingsDraft(wasOpen, isOpen, settings, localSettings);
        if (draft !== localSettings) {
            setLocalSettings(draft);
            setTestStatus("idle");
        }
    }

    if (!isOpen) return null;

    const handleSave = () => {
        onSave(localSettings);
        onClose();
    };

    const handleTest = async () => {
        setTestStatus("testing");
        try {
            if (localSettings.aiProvider === "ollama") {
                const res = await fetch(`${localSettings.ollama.url}/api/tags`);
                setTestStatus(res.ok ? "success" : "failed");
            } else if (localSettings.aiProvider === "openai") {
                setTestStatus(localSettings.openai.apiKey ? "success" : "failed");
            } else {
                setTestStatus("idle");
            }
        } catch {
            setTestStatus("failed");
        }
        setTimeout(() => setTestStatus("idle"), 2000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-xl">
                {/* Header */}
                <div className="mb-6 flex items-center justify-between">
                    <h2 className="text-xl font-semibold">{t.settingsTitle}</h2>
                    <button
                        onClick={onClose}
                        className="rounded-lg p-2 text-secondary hover:bg-hover"
                    >
                        ✕
                    </button>
                </div>

                {/* Language */}
                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium">{t.language}</label>
                    <p className="mb-2 text-xs text-secondary">{t.languageDesc}</p>
                    <div className="flex gap-2">
                        {(["zh", "en"] as Locale[]).map((locale) => (
                            <button
                                key={locale}
                                onClick={() =>
                                    setLocalSettings((s) => ({ ...s, locale }))
                                }
                                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${localSettings.locale === locale
                                        ? "bg-foreground text-background"
                                        : "border border-border hover:bg-hover"
                                    }`}
                            >
                                {locale === "zh" ? "简体中文" : "English"}
                            </button>
                        ))}
                    </div>
                </div>

                {/* AI Provider */}
                <div className="mb-6">
                    <label className="mb-2 block text-sm font-medium">{t.aiProvider}</label>
                    <p className="mb-2 text-xs text-secondary">{t.aiProviderDesc}</p>
                    <div className="flex gap-2">
                        {(["ollama", "openai", "none"] as AIProvider[]).map((provider) => (
                            <button
                                key={provider}
                                onClick={() =>
                                    setLocalSettings((s) => ({ ...s, aiProvider: provider }))
                                }
                                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${localSettings.aiProvider === provider
                                        ? "bg-foreground text-background"
                                        : "border border-border hover:bg-hover"
                                    }`}
                            >
                                {provider === "ollama"
                                    ? "Ollama"
                                    : provider === "openai"
                                        ? "OpenAI"
                                        : localSettings.locale === "zh" ? "关闭" : "Off"}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Ollama Config */}
                {localSettings.aiProvider === "ollama" && (
                    <div className="mb-6 space-y-4 rounded-lg border border-border p-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                {t.ollamaUrl}
                            </label>
                            <input
                                type="text"
                                value={localSettings.ollama.url}
                                onChange={(e) =>
                                    setLocalSettings((s) => ({
                                        ...s,
                                        ollama: { ...s.ollama, url: e.target.value },
                                    }))
                                }
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                                placeholder="http://localhost:11434"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                {t.ollamaModel}
                            </label>
                            <input
                                type="text"
                                value={localSettings.ollama.model}
                                onChange={(e) =>
                                    setLocalSettings((s) => ({
                                        ...s,
                                        ollama: { ...s.ollama, model: e.target.value },
                                    }))
                                }
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                                placeholder="qwen2.5:latest"
                            />
                        </div>
                    </div>
                )}

                {/* OpenAI Config */}
                {localSettings.aiProvider === "openai" && (
                    <div className="mb-6 space-y-4 rounded-lg border border-border p-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                {t.openaiKey}
                            </label>
                            <input
                                type="password"
                                value={localSettings.openai.apiKey}
                                onChange={(e) =>
                                    setLocalSettings((s) => ({
                                        ...s,
                                        openai: { ...s.openai, apiKey: e.target.value },
                                    }))
                                }
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                                placeholder="sk-..."
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                {t.openaiModel}
                            </label>
                            <input
                                type="text"
                                value={localSettings.openai.model}
                                onChange={(e) =>
                                    setLocalSettings((s) => ({
                                        ...s,
                                        openai: { ...s.openai, model: e.target.value },
                                    }))
                                }
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
                                placeholder="gpt-4o-mini"
                            />
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-between">
                    <button
                        onClick={handleTest}
                        disabled={localSettings.aiProvider === "none"}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-hover disabled:opacity-40"
                    >
                        {testStatus === "testing"
                            ? "..."
                            : testStatus === "success"
                                ? `✓ ${t.connectionSuccess}`
                                : testStatus === "failed"
                                    ? `✗ ${t.connectionFailed}`
                                    : t.testConnection}
                    </button>
                    <div className="flex gap-2">
                        <button
                            onClick={onClose}
                            className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition-colors hover:bg-hover"
                        >
                            {t.close}
                        </button>
                        <button
                            onClick={handleSave}
                            className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80"
                        >
                            {localSettings.locale === "zh" ? "保存" : "Save"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
