import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/lib/text-note-submit.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { submitTextNote } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('failed save keeps the draft and a retry succeeds without duplicating the note', async () => {
  const saved = [];
  let attempts = 0;
  const createNote = async (content) => {
    attempts++;
    if (attempts === 1) throw new Error('storage write failed');
    saved.push(content);
  };

  const failed = await submitTextNote('my draft', createNote);
  assert.equal(failed.ok, false);
  assert.equal(failed.draft, 'my draft');
  assert.deepEqual(saved, []);

  const retried = await submitTextNote(failed.draft, createNote);
  assert.deepEqual(retried, { ok: true, draft: '' });
  assert.deepEqual(saved, ['my draft']);
  assert.equal(attempts, 2);
});

test('successful save clears the draft', async () => {
  const result = await submitTextNote('hello', async () => {});
  assert.deepEqual(result, { ok: true, draft: '' });
});
