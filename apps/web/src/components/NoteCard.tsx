import type { Note } from "@/lib/notes";
import type { Translations } from "@/lib/i18n";

function formatRelativeTime(dateStr: string, t: Translations): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);

  if (diffMins < 1) return t.justNow;
  if (diffMins < 60) return t.minutesAgo(diffMins);
  if (diffHours < 24) return t.hoursAgo(diffHours);
  return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

export default function NoteCard({
  note,
  noteNumber,
  t,
  onDelete,
}: {
  note: Note;
  noteNumber: number;
  t: Translations;
  onDelete: (id: string) => void;
}) {
  const title = note.title?.trim().replace(/\s+/g, " ") || t.untitledNote;
  const characters = Array.from(title);
  const context = characters.length > 40 ? `${characters.slice(0, 40).join("")}…` : title;
  return (
    <article className="group rounded-lg border border-border bg-background p-4 transition-colors hover:border-secondary/30 hover:bg-hover">
      {note.type === "image" && note.imageUrl && (
        <img
          src={note.imageUrl}
          alt="Note image"
          className="mb-3 max-h-48 rounded-lg object-cover"
        />
      )}
      {note.type === "voice" && note.imageUrl && (
        <audio
          src={note.imageUrl}
          controls
          className="mb-3 w-full"
        />
      )}
      {note.title && <h3 className="mb-2 font-medium leading-snug">{note.title}</h3>}
      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/90">
        {note.content}
      </p>
      <div className="mt-3 flex items-center justify-between text-xs text-secondary/60">
        <div className="flex items-center gap-2">
          {note.type === "voice" && <span>🎤</span>}
          {note.type === "image" && <span>🖼️</span>}
          <time>{formatRelativeTime(note.createdAt, t)}</time>
        </div>
        <button
          aria-label={t.deleteNote(noteNumber, context)}
          onClick={() => onDelete(note.id)}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600"
        >
          {t.delete}
        </button>
      </div>
    </article>
  );
}
