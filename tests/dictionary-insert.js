/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert');
const vm = require('vm');
const babel = require('@babel/core');

function load(file) {
  const { code } = babel.transformFileSync(file, {
    presets: [
      [require.resolve('@babel/preset-env'), { targets: { node: '12' } }],
      require.resolve('@babel/preset-typescript')
    ],
    babelrc: false,
    configFile: false
  });
  const exports = {};
  vm.runInNewContext(code, { exports, require: () => ({}) });
  return exports;
}

const { insertAtCursor } = load('src/components/Dictionary/insert.ts');

const createEditor = ({
  readOnly = false,
  cursor = { row: 1, column: 2 }
} = {}) => {
  const calls = [];
  return {
    calls,
    getReadOnly: () => readOnly,
    getCursorPosition: () => cursor,
    clearSelection: () => calls.push(['clearSelection']),
    focus: () => calls.push(['focus']),
    moveCursorToPosition: position =>
      calls.push(['moveCursorToPosition', position]),
    getSession: () => ({
      getDocument: () => ({
        insert: (position, text) => {
          calls.push(['insert', position, text]);
          return { row: position.row, column: position.column + text.length };
        }
      })
    })
  };
};

// Пока редактор не готов, вставка не выполняется и не падает.
assert.strictEqual(insertAtCursor(null, 'элемент'), false);

// В режиме чтения редактор не меняется.
const readOnly = createEditor({ readOnly: true });
assert.strictEqual(insertAtCursor(readOnly, 'элемент'), false);
assert.deepStrictEqual(readOnly.calls, []);

// Пустой текст не вставляется.
const empty = createEditor();
assert.strictEqual(insertAtCursor(empty, ''), false);
assert.deepStrictEqual(empty.calls, []);

// Шаблон встаёт у курсора, курсор остаётся после него, фокус возвращается.
const editor = createEditor({ cursor: { row: 3, column: 5 } });
assert.strictEqual(insertAtCursor(editor, 'элемент'), true);
assert.deepStrictEqual(editor.calls, [
  ['clearSelection'],
  ['insert', { row: 3, column: 5 }, 'элемент'],
  ['moveCursorToPosition', { row: 3, column: 12 }],
  ['focus']
]);

console.log('Проверки вставки шаблона в текст пройдены');
