/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
const assert = require('assert');
const vm = require('vm');
const babel = require('@babel/core');
const { URLSearchParams } = require('url');

function load(file, context) {
  const { code } = babel.transformFileSync(file, {
    presets: [
      [require.resolve('@babel/preset-env'), { targets: { node: '12' } }],
      require.resolve('@babel/preset-typescript')
    ],
    babelrc: false,
    configFile: false
  });
  const exports = {};
  vm.runInNewContext(code, { ...context, exports });
  return exports;
}

const window = { serverData: { ['curcnpt_id']: '123', llmChatUrl: '/chat' } };
let replies, checks, requests, texts;
const request = load('src/redux/helpers/request.ts', {
  window,
  URLSearchParams,
  FormData: URLSearchParams,
  DOMParser: class {
    parseFromString(text) {
      return { body: { textContent: text } };
    }
  },
  TextDecoder: class {
    decode(bytes) {
      return Buffer.from(bytes).toString();
    }
  },
  fetch(url, options) {
    if (url === '/chat') {
      requests.push(JSON.parse(options.body));
      const reply = replies.shift();
      if (typeof reply === 'object') return reply;
      return { ok: true, status: 200, text: () => JSON.stringify({ reply }) };
    }
    assert.strictEqual(options.body.get('menu_item'), 'CC_validate_only');
    texts.push(options.body.get('curcnpt_text'));
    return { ok: true, arrayBuffer: () => Buffer.from(checks.shift()) };
  }
});

class Controller {
  constructor() {
    this.signal = {
      aborted: false,
      addEventListener: (name, fn) => {
        this.listener = fn;
      },
      removeEventListener: () => {
        this.listener = null;
      }
    };
  }
  abort() {
    this.signal.aborted = true;
    if (this.listener) this.listener();
  }
}
const flow = load('src/components/ChatWidget/validation.ts', {
  window,
  require: () => request,
  TextEncoder: require('util').TextEncoder,
  AbortController: Controller,
  setTimeout,
  clearTimeout
});
const good = '~~DIVIDER~~Команда выполнена успешно.\n[1]\ncurcnpt_id: 123';
const bad =
  'ошибка.~~DIVIDER~~Входное выражение неправильно!\n[1]\ncurcnpt_id: 123';
const block = text =>
  '```ezop\n' + text + '\n```\nИспользованы шаблоны: [1], [99999], [1]';
const base = { text: 'a - область.', offset: 12, title: 'Тест', id: '123' };
const run = (answers, results, snapshot = base, reasoning) => {
  replies = answers;
  checks = results;
  requests = [];
  texts = [];
  return flow.generate(
    [{ role: 'user', content: 'Задание' }],
    [{ name: 'форма' }],
    'Qwen3.8-27B',
    snapshot,
    new Controller().signal,
    status => assert(status.length > 0),
    reasoning
  );
};

async function test() {
  const fragment = 'x - элемент области a.';
  const questions = 'Что такое a? Какие элементы\nв области a?';
  const query = await run([block(questions)], [], { ...base, id: '' });
  assert.strictEqual(query.fragment, questions);
  assert.strictEqual(query.validation, 'skipped');
  assert.deepStrictEqual(texts, []);

  const definition = '«Что?» - имя. /* ? */ x = 1.5.';
  const mixed = questions + ' ' + definition + '\nКаков x? ' + fragment;
  const reply = await run([block(mixed)], [good]);
  assert.strictEqual(reply.fragment, mixed);
  assert.strictEqual(reply.validation, 'definitions');
  assert.deepStrictEqual(texts, [
    base.text + '\n' + definition + ' ' + fragment
  ]);

  const fixed = await run(
    [block('ошибка. Что?'), block(fragment + ' Что?')],
    [bad, good, good]
  );
  assert.strictEqual(fixed.fragment, fragment + ' Что?');
  assert.deepStrictEqual(texts, [
    base.text + '\nошибка.',
    base.text,
    base.text + '\n' + fragment
  ]);

  assert(requests.every(item => item.reasoning === false));
  const first = block('ошибка.');
  await run([first, block(fragment)], [bad, good, good], base, true);
  assert.deepStrictEqual(
    requests.map(item => item.reasoning),
    [true, true]
  );
  const response = (body, status = 200) => ({
    ok: status === 200,
    status,
    text: () => body
  });
  await assert.rejects(
    run([response('<html>secret')], []),
    /Попытка 1 из 5.*HTTP 200.*HTML вместо JSON\.$/
  );
  await assert.rejects(
    run(
      [response('<b>Maximum execution time of 120 seconds exceeded in secret')],
      []
    ),
    /время выполнения PHP\.$/
  );
  await assert.rejects(run([response('', 502)], []), /HTTP 502.*Пустой ответ/);
  await assert.rejects(run([response('{')], []), /Некорректный JSON/);
  await assert.rejects(run([response('{}')], []), /reply/);
  const failed = await run(
    [first, response(JSON.stringify({ reply: 'Истекло время' }), 504)],
    [bad, good]
  );
  assert.match(failed.problem, /Попытка 2 из 5.*Истекло время/);
  let answer = await run([first, block(fragment)], [bad, good, good]);
  assert.strictEqual(answer.fragment, fragment);
  assert.strictEqual(answer.attempts, 2);
  assert.deepStrictEqual(Object.keys(answer.templates), ['[1]']);
  assert.deepStrictEqual(texts, [
    base.text + '\nошибка.',
    base.text,
    base.text + '\n' + fragment
  ]);
  assert.deepStrictEqual(
    requests.map(item => item.ontologyText),
    [base.text, base.text]
  );
  const retry = requests[1].messages;
  const correction = retry[retry.length - 1].content;
  assert(
    correction.includes('Пересмотри выбор шаблона и типы его аргументов.')
  );
  assert(correction.includes('Верни весь исправленный фрагмент'));
  assert.strictEqual(retry[1].content, first);
  assert(retry[2].content.includes('Входное выражение неправильно!'));
  assert(!retry[2].content.includes('curcnpt_id'));
  assert(!JSON.stringify(retry).includes(base.text));

  answer = await run(Array(5).fill(first), [bad, good, bad, bad, bad, bad]);
  assert.strictEqual(requests.length, 5);
  assert.strictEqual(answer.attempts, 5);
  assert(answer.problem && !answer.fragment);
  answer = await run([first], [bad, bad]);
  assert(answer.problem.includes('исходном тексте'));
  assert.strictEqual(requests.length, 1);
  answer = await run(['Что вы имели в виду?'], []);
  assert(!answer.fragment && !answer.problem && texts.length === 0);
  answer = await run([block(fragment)], ['invalid']);
  assert(answer.problem && !answer.fragment);
  answer = await run([first], [], { ...base, id: '' });
  assert(answer.problem && !answer.fragment && !texts.length);
  answer = await run([block('x.') + block('y.'), block(fragment)], [good]);
  assert.strictEqual(answer.attempts, 2);
  assert.strictEqual(texts.length, 1);
  texts = [];
  checks = [good];
  assert.strictEqual(
    await flow.validateFragment(base, 'Что?', new Controller().signal),
    false
  );
  assert.deepStrictEqual(texts, []);
  checks = [good];
  assert.strictEqual(
    await flow.validateFragment(base, fragment, new Controller().signal),
    true
  );
  assert.deepStrictEqual(texts, [base.text + '\n' + fragment]);
  checks = [bad, bad];
  await assert.rejects(
    flow.validateFragment(base, fragment, new Controller().signal),
    error =>
      error.message.includes('Ошибка уже есть в тексте редактора.') &&
      error.name === 'ошибка.' &&
      flow.correctionRequest(error, base, fragment) === ''
  );
  const correctionSnapshot = { ...base, text: 'a.\nb.', offset: 3 };
  const rejectedFragment = 'x. ошибка. Что?';
  checks = ['ошибка.\nb.' + bad.slice('ошибка.'.length), good];
  await assert.rejects(
    flow.validateFragment(
      correctionSnapshot,
      rejectedFragment,
      new Controller().signal
    ),
    error => {
      const message = flow.correctionRequest(
        error,
        correctionSnapshot,
        rejectedFragment
      );
      assert(message.includes('```ezop\n' + rejectedFragment + '\n```'));
      assert(message.includes('Необработанный остаток:\nошибка.\n\n'));
      assert(message.includes('Входное выражение неправильно!'));
      assert(!message.includes('curcnpt_id'));
      assert(!message.includes('b.'));
      return true;
    }
  );
  assert.strictEqual(
    flow.correctionRequest(new Error('Сбой связи'), base, fragment),
    ''
  );
  assert.strictEqual(
    flow.insertion({ text: 'a.\r\nb.', offset: 4 }, 'c.\nd.').combined,
    'a.\r\nc.\r\nd.\r\nb.'
  );
  assert.strictEqual(
    flow.insertion({ text: 'a.', offset: 0 }, 'b.').combined,
    'b.\na.'
  );
  global.window = global;
  require('ace-builds/src-noconflict/ace');
  const Document = global.ace.require('ace/document').Document;
  const doc = new Document('a.\r\nb.');
  const point = { row: 1, column: 0 };
  const plan = flow.insertion(
    { text: doc.getValue(), offset: doc.positionToIndex(point) },
    'c.\nd.'
  );
  doc.insert(point, plan.addition);
  assert.strictEqual(doc.getValue(), plan.combined);
  assert.strictEqual(doc.getValue(), 'a.\r\nc.\r\nd.\r\nb.');
  console.log('Проверки чата пройдены');
}
test().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
