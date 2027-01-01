import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { getTranslations } from '../src/lib/i18n.ts';

const source = await readFile(new URL('../src/components/NoteCard.tsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
});
const compiled = { exports: {} };
new Function('require', 'module', 'exports', outputText)(createRequire(import.meta.url), compiled, compiled.exports);
const NoteCard = compiled.exports.default;

const notes = ['Project plan', 'Project plan', null, '  ', 'Very long ' + '📝'.repeat(70)].map((title, index) => ({
  id: `internal-${index}`,
  content: 'Private note body must not appear in its button label',
  title,
  createdAt: '2026-12-31T00:00:00.000Z',
  type: 'text',
}));

function renderCards(locale, order) {
  const t = getTranslations(locale);
  const deleted = [];
  return order.map((index) => {
    const note = notes[index];
    const element = NoteCard({ note, t, noteNumber: index + 1, onDelete: (id) => deleted.push(id) });
    const markup = renderToStaticMarkup(element);
    const button = markup.match(/<button\b[^>]*>(.*?)<\/button>/);
    assert.ok(button, 'note still has one visible delete button');
    assert.equal(button[1], t.delete);
    const label = button[0].match(/aria-label="([^"]+)"/)?.[1];
    assert.ok(label, 'delete button has a contextual accessible name');
    assert.ok(!label.includes(note.id) && !label.includes(note.content));
    assert.ok(label.startsWith(t.delete));
    // The actual React callback must target the same note even when groups reorder notes.
    const footer = element.props.children.at(-1);
    const deleteButton = footer.props.children.at(-1);
    deleteButton.props.onClick();
    assert.equal(deleted.at(-1), note.id);
    return label;
  });
}

for (const locale of ['en', 'zh']) {
  test(`${locale}: accessible names remain distinct in timeline and grouped card order`, () => {
    const labels = renderCards(locale, [0, 1, 2, 3, 4]);
    assert.equal(new Set(labels).size, notes.length);
    const expected = locale === 'en'
      ? ['Delete note 1: Project plan', 'Delete note 2: Project plan', 'Delete note 3: Untitled note', 'Delete note 4: Untitled note']
      : ['删除第 1 条笔记：Project plan', '删除第 2 条笔记：Project plan', '删除第 3 条笔记：无标题笔记', '删除第 4 条笔记：无标题笔记'];
    assert.deepEqual(labels.slice(0, 4), expected);
    assert.ok(Array.from(labels[4]).length < 75, 'long title is bounded');
    assert.ok(labels[4].endsWith('…'));
    // Groups may rearrange the same cards, but their note numbers stay consistent.
    const groupOrder = [3, 0, 4, 2, 1];
    assert.deepEqual(renderCards(locale, groupOrder), groupOrder.map(index => labels[index]));
  });
}
