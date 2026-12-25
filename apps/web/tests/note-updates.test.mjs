import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/notes.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { addNote, deleteNote, loadNotes, saveNotes, updateNoteTitle } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function note(id) {
  return { id, content: id, title: null, createdAt: '2026-01-01T00:00:00.000Z', type: 'text' };
}

let writes;

beforeEach(() => {
  const storage = new Map();
  writes = 0;
  globalThis.window = {};
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => { writes++; storage.set(key, value); },
  } });
});

afterEach(() => {
  delete globalThis.window;
  delete globalThis.localStorage;
});

test('pending title completion cannot restore a deleted target', async () => {
  addNote(note('target'));
  const pending = deferred();
  const completion = pending.promise.then((title) => updateNoteTitle('target', title));
  deleteNote('target');
  const beforeCompletion = writes;
  pending.resolve('Late title');
  assert.deepEqual(await completion, []);
  assert.deepEqual(loadNotes(), []);
  assert.equal(writes, beforeCompletion);
});

test('pending title completion preserves other additions and deletions', async () => {
  saveNotes([note('old')]);
  addNote(note('target'));
  const pending = deferred();
  const completion = pending.promise.then((title) => updateNoteTitle('target', title));
  deleteNote('old');
  addNote(note('other'));
  pending.resolve('Title');
  const expected = [note('other'), { ...note('target'), title: 'Title' }];
  assert.deepEqual(await completion, expected);
  assert.deepEqual(loadNotes(), expected);
});

test('normal title completion updates only its target and persists the result', () => {
  saveNotes([note('other')]);
  addNote(note('target'));
  const expected = [{ ...note('target'), title: 'Title' }, note('other')];
  assert.deepEqual(updateNoteTitle('target', 'Title'), expected);
  assert.deepEqual(loadNotes(), expected);
});
