/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const babel = require('@babel/core');
const { URLSearchParams } = require('url');

const source = fs.readFileSync('src/redux/helpers/request.ts', 'utf8');
const compiled = babel.transformSync(source, {
  filename: 'request.ts',
  presets: [
    [require.resolve('@babel/preset-env'), { targets: { node: '12' } }],
    require.resolve('@babel/preset-typescript')
  ],
  babelrc: false,
  configFile: false
}).code;

class FormData {
  constructor() {
    this.entries = [];
  }
  append(name, value) {
    this.entries.push([name, value]);
  }
  [Symbol.iterator]() {
    return this.entries[Symbol.iterator]();
  }
}

class DOMParser {
  parseFromString(text) {
    return { body: { textContent: text } };
  }
}

class TextDecoder {
  decode(bytes) {
    return Buffer.from(bytes).toString('utf8');
  }
}

let request;
const context = {
  exports: {},
  window: {
    serverData: { ['curcnpt_id']: '123', ontology: { author: 'test-author' } }
  },
  FormData,
  URLSearchParams,
  TextDecoder,
  DOMParser,
  Uint8Array,
  ArrayBuffer,
  console,
  fetch: (url, options) => {
    request = { url, options };
    const bytes = Buffer.from('answer~~DIVIDER~~~~DIVIDER~~logs', 'utf8');
    return Promise.resolve({
      arrayBuffer: () =>
        Promise.resolve(
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength
          )
        )
    });
  }
};
vm.runInNewContext(compiled, context);
context.exports
  .requestRunCommand('test.')
  .then(result => {
    assert.strictEqual(request.url, '/ezop/exe/editor.exe');
    assert.strictEqual(request.options.body.get('user'), 'test-author');
    assert.strictEqual(request.options.body.get('cmd'), 'test.');
    assert.strictEqual(result[0], 'answer');
    assert.strictEqual(result[1], 'logs');
    console.log('query request: ok');
  })
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
