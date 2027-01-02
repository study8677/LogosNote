import { readFile } from "node:fs/promises";
import { compileFunction } from "node:vm";
import ts from "typescript";
import { describeImage } from "../src/lib/ai.ts";
import { saveTextDraft } from "../src/lib/draft.ts";
import { getTranslations } from "../src/lib/i18n.ts";
import { searchCurrentNotes } from "../src/lib/search.ts";

// Supply browser APIs to the page and note store without replacing Node globals.
async function compile(fileName, parameters) {
  const source = await readFile(new URL(fileName, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React, jsxFactory: "element",
    },
  });
  return compileFunction(outputText, ["exports", ...parameters], { filename: fileName });
}
const loadPage = await compile("../src/app/page.tsx", ["require", "element", "FileReader"]);
const loadStore = await compile("../src/lib/notes.ts", ["window", "localStorage"]);

export function capturePage(t, settings) {
  const data = new Map();
  const notes = {};
  loadStore(notes, {}, {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  });

  const state = [];
  let mountEffects = [];
  let index = 0;
  const addNote = t.mock.fn(notes.addNote);
  const modules = {
    react: {
      useState(initial) {
        const slot = index++;
        if (!(slot in state)) state[slot] = initial;
        return [state[slot], value => { state[slot] = value; }];
      },
      useCallback: fn => fn,
      useMemo: fn => fn(),
      useRef: current => ({ current }),
      useEffect: effect => { mountEffects?.push(effect); },
    },
    "@/lib/ai": { describeImage, generateEmbedding: async () => [1] },
    "@/lib/settings": {
      loadSettings: () => settings,
      checkAIStatus: async () => false,
      generateTitle: async () => "Title",
    },
    "@/lib/notes": { ...notes, addNote },
    "@/lib/draft": { saveTextDraft },
    "@/lib/i18n": { getTranslations },
    "@/lib/search": { searchCurrentNotes },
    "@/components/SettingsModal": {},
  };
  const page = { addNote, loadNotes: notes.loadNotes };
  function element(tag, props, label) {
    if (tag === "input" && props.type === "file") page.upload = props.onChange;
    if (tag === "textarea") page.edit = props.onChange;
    if (tag === "button" && label === getTranslations(settings.locale).save) page.save = props.onClick;
  }
  class FileReader {
    readAsDataURL(file) {
      this.result = file.dataUrl;
      page.reader = this;
    }
  }
  const exports = {};
  loadPage(exports, id => modules[id], element, FileReader);
  page.render = () => {
    index = 0;
    exports.default();
  };
  page.render();
  mountEffects.forEach(effect => effect());
  mountEffects = null;
  page.render();
  return page;
}
