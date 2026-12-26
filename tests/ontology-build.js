/* eslint-env node, es6 */
/* eslint-disable @typescript-eslint/no-var-requires */
/* eslint-disable @typescript-eslint/camelcase */
const assert = require('assert');
const vm = require('vm');
const babel = require('@babel/core');
const { URLSearchParams } = require('url');

function compile(file) {
  return babel.transformFileSync(file, {
    presets: [
      [require.resolve('@babel/preset-env'), { targets: { node: '12' } }],
      require.resolve('@babel/preset-typescript')
    ],
    babelrc: false,
    configFile: false
  }).code;
}

class DOMParser {
  parseFromString(text) {
    return { body: { textContent: text.replace(/<[^>]*>/g, '') } };
  }
}

class TextDecoder {
  decode(bytes) {
    return Buffer.from(bytes).toString('utf8');
  }
}

function responseBody(text) {
  const bytes = Buffer.from(text, 'utf8');
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  );
}

async function testBuildThunk() {
  const events = [];
  let saveImpl, buildImpl;
  const request = {
    OntologyBuildError: class extends Error {},
    requestSaveOntology: (text, title, inset) => {
      events.push('save');
      return saveImpl(text, title, inset);
    },
    requestBuildOntology: (text, title) => {
      events.push('build');
      return buildImpl(text, title);
    }
  };
  const action = type => payload => ({ type, payload });
  const createAction = type => () => action(type);
  const chainableReducer = () => {
    const reducer = () => ({});
    reducer.add = () => reducer;
    return reducer;
  };
  const window = {
    serverData: {
      ontology: { isDraft: true }
    }
  };
  const ontology = {};
  const exports = {};
  vm.runInNewContext(compile('src/redux/modules/ontology.ts'), {
    exports,
    window,
    console: { error: () => undefined },
    require: name => {
      if (name === '../helpers/correction')
        return { correction: (action, logs) => logs };
      if (name === '../helpers/request') return request;
      if (name === '../helpers/typesafe-reducer')
        return { withState: chainableReducer };
      if (name === '../helpers/misc') return { changeFontSize: value => value };
      if (name === 'typesafe-actions') return { createAction };
      if (name === './operation')
        return {
          operationFsa: { set: action('OPERATION/SET') },
          afterResultPaint: () => Promise.resolve()
        };
      if (name === '../types') return {};
      throw new Error('Unexpected import: ' + name);
    }
  });
  Object.assign(ontology, exports);

  window.serverData.curcnpt_id = '123';
  window.confirm = () => false;
  const state = {
    operation: null,
    ontology: { value: 'текст.', name: 'Тест', builtId: '' }
  };
  const publish = () =>
    ontology.publishOntology()(
      a => {
        if (a.type === 'OPERATION/SET') state.operation = a.payload;
      },
      () => state
    );
  let count = 0;
  request.requestPublishOntology = () => {
    count++;
    return Promise.resolve(456);
  };
  await publish();
  state.ontology.builtId = '123';
  await publish();
  assert.strictEqual(count, 0);
  window.confirm = () => true;
  window.location = {
    replace: url => assert.strictEqual(url, '/ezop/?q=node/456')
  };
  await Promise.all([publish(), publish()]);
  assert.strictEqual(count, 1);
  assert.strictEqual(window.serverData.ontology.isDraft, false);
  await publish();
  assert.strictEqual(count, 1);

  async function build({ isDraft = true, text = 'текст.', name = 'Черновик' }) {
    events.length = 0;
    window.serverData.ontology.isDraft = isDraft;
    const actions = [];
    const state = { operation: null, ontology: { value: text, name } };
    await ontology.buildOntology()(
      a => actions.push(a),
      () => state
    );
    const last = type =>
      actions.filter(a => a.type === type)[
        actions.filter(a => a.type === type).length - 1
      ];
    return {
      events: events.slice(),
      saved: last('ONTOLOGY/SET_SAVED'),
      statusText: last('ONTOLOGY/SET_STATUS_TEXT').payload,
      result: last('ONTOLOGY/SET_ONTOLOGY').payload
    };
  }

  async function checkSave(status) {
    events.length = 0;
    const state = {
      operation: null,
      ontology: { value: 'текст.', name: 'Черновик' }
    };
    const dispatch = action => {
      if (action.type === 'ONTOLOGY/SET_SAVED') {
        assert.strictEqual(action.payload.value, 'текст.');
        assert.strictEqual(action.payload.name, 'Черновик');
        events.push('saved');
      }
      if (action.type === 'OPERATION/SET') state.operation = action.payload;
      if (action.type === 'ONTOLOGY/SET_ONTOLOGY') {
        assert.strictEqual(state.operation, 'save');
        assert.strictEqual(action.payload.status, status);
        events.push(status);
      }
    };
    const save = ontology.saveOntology();
    const pending = save(dispatch, () => state);
    state.ontology.value = 'новая правка';
    assert.strictEqual(state.operation, 'save');
    await save(dispatch, () => state);
    await pending;
    assert.deepStrictEqual(
      events,
      status === 'success' ? ['save', 'saved', status] : ['save', status]
    );
    assert.strictEqual(state.operation, null);
  }

  const saved = [];
  saveImpl = (...args) => {
    saved.push(args);
    return Promise.resolve('saved');
  };
  buildImpl = () => Promise.resolve('build logs');

  let result = await build({});
  assert.deepStrictEqual(result.events, ['save', 'build']);
  assert.deepStrictEqual(saved[0], ['текст.', 'Черновик', 'CC']);
  assert.strictEqual(result.saved.payload.value, 'текст.');
  assert.strictEqual(result.saved.payload.name, 'Черновик');
  assert.strictEqual(result.result.status, 'success');
  assert.strictEqual(result.statusText, 'Черновик сохранён и построен');

  await checkSave('success');

  saveImpl = () => {
    const error = new Error('Нет связи с Drupal');
    error.name = 'Ошибка сохранения';
    return Promise.reject(error);
  };
  buildImpl = () => {
    throw new Error('Построение не должно вызываться');
  };
  await checkSave('error');
  result = await build({});
  assert.deepStrictEqual(result.events, ['save']);
  assert.strictEqual(result.saved, undefined);
  assert.strictEqual(result.result.status, 'error');
  assert.strictEqual(result.result.error, 'Ошибка сохранения');
  assert.strictEqual(result.result.logs, 'Нет связи с Drupal');
  assert.strictEqual(
    result.statusText,
    'Ошибка сохранения. Построение не выполнено'
  );

  saveImpl = () => Promise.resolve('saved');
  buildImpl = () => {
    const error = new Error('Неизвестное слово');
    error.name = 'Ошибка ядра';
    return Promise.reject(error);
  };
  result = await build({});
  assert.deepStrictEqual(result.events, ['save', 'build']);
  assert.strictEqual(result.result.status, 'error');
  assert.strictEqual(result.result.logs, 'Неизвестное слово');
  assert.strictEqual(result.saved.payload.value, 'текст.');
  assert.strictEqual(result.statusText, 'Черновик сохранён, ошибка построения');

  saveImpl = () => {
    throw new Error('Сохранение не должно вызываться');
  };
  buildImpl = () => Promise.resolve('build logs');
  result = await build({ isDraft: false });
  assert.deepStrictEqual(result.events, ['build']);
  assert.strictEqual(result.statusText, 'Онтология построена');

  buildImpl = () => {
    throw new Error('Название и текст должны быть непустыми.');
  };
  result = await build({ text: '', name: '' });
  assert.deepStrictEqual(result.events, ['build']);
  assert.strictEqual(result.result.status, 'error');
}

async function testRequestFlow() {
  const requests = [];
  let responses = [];
  const window = {
    serverData: {
      curcnpt_id: '123',
      ontology: { env_id: '1', group_id: '5' }
    }
  };
  const exports = {};
  vm.runInNewContext(compile('src/redux/helpers/request.ts'), {
    exports,
    window,
    FormData: URLSearchParams,
    URLSearchParams,
    TextDecoder,
    DOMParser,
    Uint8Array,
    ArrayBuffer,
    console,
    fetch: (url, options) => {
      requests.push({ url, body: options.body });
      return Promise.resolve(responses.shift());
    }
  });

  // Построение само по себе не сохраняет черновик в Drupal.
  responses = [
    {
      ok: true,
      status: 200,
      arrayBuffer: () => responseBody('~~DIVIDER~~logs [1]\ncurcnpt_id: 123')
    }
  ];
  let value = await exports.requestBuildOntology('текст.', 'Черновик');
  assert.strictEqual(value, 'logs [1]\ncurcnpt_id: 123');
  assert.strictEqual(requests.length, 1);
  assert.strictEqual(requests[0].url, '/ezop/exe/editor.exe');
  assert.strictEqual(requests[0].body.get('menu_item'), 'CC_build_all');

  responses = [
    {
      ok: true,
      arrayBuffer: () => responseBody('~~DIVIDER~~[1]\ncurcnpt_id: 999')
    }
  ];
  await assert.rejects(() =>
    exports.requestBuildOntology('текст.', 'Черновик')
  );
  responses = [
    { ok: true, json: () => ({ nid: 42 }) },
    { ok: true, json: () => ({}) }
  ];
  assert.strictEqual(
    await exports.requestPublishOntology('текст.', 'Черновик'),
    42
  );
  assert.strictEqual(requests[requests.length - 1].url, '../publish.php');
  await assert.rejects(() =>
    exports.requestPublishOntology('текст.', 'Черновик')
  );

  // Существующий черновик сохраняется одним SaveDraft.
  requests.length = 0;
  responses = [
    {
      ok: true,
      status: 200,
      text: () => '123Draft saved...<h1>Mthd:savedraft, GrID:5</h1>'
    }
  ];
  value = await exports.requestSaveOntology('текст.', 'Черновик', 'CC');
  assert.strictEqual(value, '123Draft saved...Mthd:savedraft, GrID:5');
  assert.strictEqual(requests.length, 1);
  assert.strictEqual(requests[0].url, '../proc_data.php?group=5');
  assert.strictEqual(requests[0].body.get('menu_item'), 'SaveDraft');

  // Новый черновик сначала получает id в ядре, затем сохраняется в Drupal.
  window.serverData.curcnpt_id = '';
  requests.length = 0;
  responses = [
    {
      ok: true,
      status: 200,
      arrayBuffer: () => responseBody('~~DIVIDER~~curcnpt_id: 777')
    },
    {
      ok: true,
      status: 200,
      text: () => '123Draft saved...<h1>Mthd:savedraft, GrID:5</h1>'
    }
  ];
  await exports.requestSaveOntology('текст.', 'Черновик', 'CC');
  assert.strictEqual(window.serverData.curcnpt_id, '777');
  assert.deepStrictEqual(
    requests.map(r => r.body.get('menu_item')),
    ['CC_save', 'SaveDraft']
  );
  assert.strictEqual(requests[1].body.get('curcnpt_id'), '777');

  // Ошибка HTTP или пустой ответ Drupal считаются ошибкой сохранения.
  window.serverData.curcnpt_id = '777';
  for (const response of [
    { ok: false, status: 500, text: () => '' },
    { ok: true, status: 200, text: () => '' }
  ]) {
    responses = [response];
    await assert.rejects(() =>
      exports.requestSaveOntology('текст.', 'Черновик', 'CC')
    );
  }
}

(async () => {
  try {
    await testBuildThunk();
    await testRequestFlow();
    console.log('ontology build: ok');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
})();
