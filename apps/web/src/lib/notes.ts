// Types for advanced features

export interface Note {
    id: string;
    content: string;
    title: string | null;
    createdAt: string;
    type: "text" | "voice" | "image";
    imageUrl?: string;
    embedding?: number[];
    clusterId?: string;
}

export interface Cluster {
    id: string;
    name: string;
    noteIds: string[];
}

// Storage keys
export const NOTES_KEY = "logosnote_notes";
export const CLUSTERS_KEY = "logosnote_clusters";

// Load/Save notes
export function loadNotes(): Note[] {
    if (typeof window === "undefined") return [];
    const stored = localStorage.getItem(NOTES_KEY);
    if (!stored) return [];
    try {
        return JSON.parse(stored);
    } catch {
        return [];
    }
}

export function saveNotes(notes: Note[]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

// Apply a change to the latest saved collection, not a snapshot captured before
// an asynchronous operation. Return the same collection that was persisted.
function updateNotes(update: (current: Note[]) => Note[]): Note[] {
    const current = loadNotes();
    const next = update(current);
    if (next !== current) saveNotes(next);
    return next;
}

export function addNote(note: Note): Note[] {
    return updateNotes((current) => [note, ...current]);
}

export function deleteNote(id: string): Note[] {
    return updateNotes((current) => current.filter((note) => note.id !== id));
}

export function updateNoteTitle(id: string, title: string): Note[] {
    return updateNotes((current) => {
        if (!current.some((note) => note.id === id)) return current;
        return current.map((note) => note.id === id ? { ...note, title } : note);
    });
}

// Load/Save clusters
export function loadClusters(): Cluster[] {
    if (typeof window === "undefined") return [];
    const stored = localStorage.getItem(CLUSTERS_KEY);
    if (!stored) return [];
    try {
        return JSON.parse(stored);
    } catch {
        return [];
    }
}

export function saveClusters(clusters: Cluster[]): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(CLUSTERS_KEY, JSON.stringify(clusters));
}

export function groupsForNotes(notes: Note[]): Cluster[] {
    if (notes.length < 3) return [];
    return clusterNotes(notes, Math.min(5, Math.ceil(notes.length / 3)));
}

// Simple embedding using character codes (fallback when AI not available)
export function simpleEmbedding(text: string): number[] {
    const vector = new Array(64).fill(0);
    const words = text.toLowerCase().split(/\s+/);
    words.forEach((word, i) => {
        for (let j = 0; j < word.length && j < 64; j++) {
            vector[(i + j) % 64] += word.charCodeAt(j) / 255;
        }
    });
    // Normalize
    const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
    return vector.map((v) => v / magnitude);
}

// Cosine similarity
export function cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    let dot = 0,
        normA = 0,
        normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

export function notesForQuestion(notes: Note[], question: string): Note[] {
    const query = simpleEmbedding(question);
    // Keep all scores in one space, even when only one stored vector is incompatible.
    const useStored = notes.every(({ embedding }) =>
        embedding?.length === query.length && isValidEmbedding(embedding)
    );

    return notes
        .map((note) => ({
            note,
            similarity: cosineSimilarity(query, useStored ? note.embedding! : simpleEmbedding(note.content)),
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5)
        .map(({ note }) => note);
}

// K-means clustering - works with 2+ notes
export function clusterNotes(notes: Note[], k: number = 3): Cluster[] {
    // Need at least 2 notes to cluster
    if (notes.length < 2) {
        return [
            {
                id: "default",
                name: "所有笔记",
                noteIds: notes.map((n) => n.id),
            },
        ];
    }

    // A centroid can only be computed from vectors of the same dimension.
    // Missing or malformed stored vectors use the existing local fallback.
    const byDimension = new Map<number, (Note & { embedding: number[] })[]>();
    for (const note of notes) {
        const embedding = isValidEmbedding(note.embedding)
            ? note.embedding
            : simpleEmbedding(note.content);
        const group = byDimension.get(embedding.length) ?? [];
        group.push({ ...note, embedding });
        byDimension.set(embedding.length, group);
    }

    const groups = [...byDimension.values()].map((group) => ({ notes: group, k: 1 }));
    // Respect the requested cluster budget where possible. If there are more
    // dimensions than k, keep at least one group per dimension rather than
    // averaging incompatible vectors. Allocate spare centers to larger groups.
    const targetK = Math.min(k, Math.ceil(notes.length / 2));
    for (let allocated = groups.length; allocated < targetK; allocated++) {
        const next = groups
            .filter((group) => group.k < Math.ceil(group.notes.length / 2))
            .reduce<typeof groups[number] | undefined>((best, group) =>
                !best || group.notes.length / group.k > best.notes.length / best.k ? group : best,
                undefined,
            );
        if (!next) break;
        next.k++;
    }

    const clusters: Cluster[] = [];
    for (const group of groups) {
        clusters.push(...clusterCompatibleNotes(group.notes, group.k, clusters.length));
    }
    return clusters;
}

function isValidEmbedding(embedding: number[] | undefined): embedding is number[] {
    if (!Array.isArray(embedding) || embedding.length === 0) return false;
    // for...of also rejects missing entries in a sparse array.
    for (const value of embedding) {
        if (!Number.isFinite(value)) return false;
    }
    return true;
}

function clusterCompatibleNotes(
    notes: (Note & { embedding: number[] })[],
    actualK: number,
    offset: number,
): Cluster[] {
    const embeddings = notes.map((note) => note.embedding);
    const dimension = embeddings[0].length;
    const assignments = new Array(embeddings.length).fill(0);

    // Initialize centroids randomly
    const centroids: number[][] = [];
    const used = new Set<number>();
    while (centroids.length < actualK) {
        const idx = Math.floor(Math.random() * embeddings.length);
        if (!used.has(idx)) {
            used.add(idx);
            centroids.push([...embeddings[idx]]);
        }
    }

    // Iterate
    for (let iter = 0; iter < 10; iter++) {
        // Assign to nearest centroid
        for (let i = 0; i < embeddings.length; i++) {
            let maxSim = -1;
            let bestCluster = 0;
            for (let c = 0; c < actualK; c++) {
                const sim = cosineSimilarity(embeddings[i], centroids[c]);
                if (sim > maxSim) {
                    maxSim = sim;
                    bestCluster = c;
                }
            }
            assignments[i] = bestCluster;
        }

        // Update centroids
        for (let c = 0; c < actualK; c++) {
            const clusterEmbeddings = embeddings.filter((_, i) => assignments[i] === c);
            if (clusterEmbeddings.length > 0) {
                centroids[c] = new Array(dimension).fill(0);
                clusterEmbeddings.forEach((e) => {
                    e.forEach((v, j) => (centroids[c][j] += v));
                });
                centroids[c] = centroids[c].map((v) => v / clusterEmbeddings.length);
            }
        }
    }

    // Create clusters
    const clusters: Cluster[] = [];
    for (let c = 0; c < actualK; c++) {
        const noteIds = notes
            .filter((_, i) => assignments[i] === c)
            .map((n) => n.id);
        if (noteIds.length > 0) {
            // Generate cluster name from first note
            const firstNote = notes.find((n) => n.id === noteIds[0]);
            clusters.push({
                id: `cluster-${offset + clusters.length}`,
                name: firstNote?.title || `分组 ${offset + clusters.length + 1}`,
                noteIds,
            });
        }
    }

    return clusters;
}

// Find similar notes
export function findSimilarNotes(
    targetNote: Note,
    allNotes: Note[],
    limit: number = 5
): Note[] {
    if (!targetNote.embedding) return [];
    return allNotes
        .filter((n) => n.id !== targetNote.id && n.embedding)
        .map((n) => ({
            note: n,
            similarity: cosineSimilarity(targetNote.embedding!, n.embedding!),
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)
        .map((item) => item.note);
}
