/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert');
const fs = require('fs');
const ts = require('typescript');
const vm = require('vm');

const source = fs.readFileSync(
  'src/components/Dictionary/observeSelection.ts',
  'utf8'
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2019
  }
});

const list = {
  selectedOptions: [],
  clientTop: 0,
  clientHeight: 200,
  scrollTop: 0,
  getBoundingClientRect: () => ({ top: 10 })
};
let resize;
class ResizeObserver {
  constructor(callback) {
    resize = callback;
  }
  observe(target) {
    assert.strictEqual(target, list);
  }
  disconnect() {
    resize = undefined;
  }
}

const context = { exports: {}, ResizeObserver };
vm.runInNewContext(outputText, context);
const observeSelection = context.exports.default;
const option = {
  value: '7',
  offset: 166,
  height: 32,
  getBoundingClientRect() {
    const top = 10 + this.offset - list.scrollTop;
    return { top, bottom: top + this.height, height: this.height };
  }
};
list.selectedOptions = [option];
const stop = observeSelection(list, 7);
assert.strictEqual(list.scrollTop, 0);
// Несколько этапов раскрытия и последующее изменение высоты окна.
for (const height of [180, 122, 64, 210, 45]) {
  list.clientHeight = height;
  resize();
  const row = option.getBoundingClientRect();
  assert(row.top >= 10 && row.bottom <= 10 + height);
}
option.offset = 0;
resize();
assert.strictEqual(list.scrollTop, 0);
option.offset = 92;
option.height = 80;
resize();
assert.strictEqual(list.scrollTop, 92);
stop();
assert.strictEqual(resize, undefined);

list.selectedOptions = [];
assert.strictEqual(observeSelection(list, 7), undefined);
const stopRestoring = observeSelection(list, -1, 50);
list.scrollTop = 0;
resize();
assert.strictEqual(list.scrollTop, 50);
stopRestoring();
