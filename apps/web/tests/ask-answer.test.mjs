import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

// Exercise Home's actual callbacks and rendered JSX, with only the hook
// scheduler, settings and provider replaced. No browser or AI calls needed.
function createHome() {
  const state = [];
  let cursor = 0;
  const pending = [];
  const settings = { locale: "en", aiProvider: "ollama" };
  const note = { id: "n1", content: "test fixture", embedding: [1] };
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = initial;
      return [state[index], (next) => { state[index] = next; }];
    },
    useRef(initial) { return { current: initial }; },
    useEffect(effect) { if (!initialized) effect(); },
    useMemo(create) { return create(); },
    useCallback(callback) { return callback; },
  };
  let initialized = false;
  const jsx = (type, props) => ({ type, props });
  const dependencies = {
    react: hooks,
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "@/lib/settings": { loadSettings: () => settings, checkAIStatus: async () => true },
    "@/lib/i18n": { getTranslations: () => ({ appName: "LogosNote", noteCount: () => "1 note" }) },
    "@/lib/notes": {
      loadNotes: () => [note], groupsForNotes: () => [], saveClusters: () => {},
      simpleEmbedding: () => [1], cosineSimilarity: () => 1,
    },
    "@/lib/ai": {
      askMyBrain(question) {
        return new Promise((resolve) => pending.push({ question, resolve }));
      },
    },
    "@/lib/search": { searchCurrentNotes: () => [] },
    "@/lib/draft": {},
    "@/components/SettingsModal": {},
  };
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: (name) => {
    assert.ok(name in dependencies, "unexpected module " + name);
    return dependencies[name];
  }});
  function render() { cursor = 0; const tree = exports.default(); initialized = true; return tree; }
  function find(tree, predicate) {
    if (Array.isArray(tree)) {
      for (const child of tree) { const match = find(child, predicate); if (match) return match; }
    } else if (tree && typeof tree === "object") {
      if (predicate(tree)) return tree;
      return find(tree.props?.children, predicate);
    }
  }
  render();
  find(render(), (node) => node.type === "button" && JSON.stringify(node.props.children).includes("💬 Ask")).props.onClick();
  const edit = (value) => find(render(), (node) => node.type === "textarea").props.onChange({ target: { value } });
  const submit = () => find(render(), (node) => node.type === "button" && node.props.children === "Ask").props.onClick();
  const content = () => JSON.stringify(render());
  return { edit, submit, content, pending };
}

test("answer retains its submitted question when the draft changes before and after completion", async () => {
  const home = createHome();
  home.edit("Original question");
  const completion = home.submit();
  assert.equal(home.pending[0].question, "Original question");
  home.edit("New draft");
  home.pending[0].resolve("Original answer");
  await completion;
  assert.match(home.content(), /Original question/);
  assert.match(home.content(), /Original answer/);
  home.edit("Another draft");
  assert.match(home.content(), /Original question/);
  assert.match(home.content(), /Original answer/);
});

test("a new submission clears the previous result and displays the new pair", async () => {
  const home = createHome();
  home.edit("First question");
  const first = home.submit();
  home.pending[0].resolve("First answer");
  await first;
  home.edit("Second question");
  const second = home.submit();
  assert.doesNotMatch(home.content(), /First answer/);
  home.pending[1].resolve("Second answer");
  await second;
  home.edit("Unsubmitted third question");
  assert.match(home.content(), /Second question/);
  assert.match(home.content(), /Second answer/);
  assert.doesNotMatch(home.content(), /First answer/);
});
