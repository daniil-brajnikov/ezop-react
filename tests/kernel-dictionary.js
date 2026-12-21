/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert');
const fs = require('fs');
const ts = require('typescript');
const source = fs.readFileSync(
  'src/components/Dictionary/kernelDictionary.ts',
  'utf8'
);
const rules = {};
require('vm').runInNewContext(
  ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2018
  }),
  { exports: rules }
);

const technical = Object.freeze({ source: 'kernel', name: 'l_command' });
assert(rules.isTechnical(technical));
assert(rules.isTechnical({ source: 'kernel', name: '@command .  ' }));
for (const source of ['environment', 'current', 'other', undefined]) {
  assert(!rules.isTechnical({ ...technical, source }));
}
for (const name of ['@expr_real + @item ', 'ob', 'new', 'unknown']) {
  assert(!rules.isTechnical({ source: 'kernel', name }));
}
console.log('kernel dictionary: ok');
