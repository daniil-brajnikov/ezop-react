import { DictionaryEntry } from '../../global';

function strip(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

export async function parseResponseWithDivider(
  response?: Response,
  keepHtmlInFirstPart = false
) {
  const resArrBuf = (await response?.arrayBuffer()) ?? new ArrayBuffer(0);
  const resArr = new Uint8Array(resArrBuf);

  const win1251decoder = new TextDecoder('windows-1251');
  const textWithHtml = win1251decoder.decode(resArr);
  const divider = '~~DIVIDER~~';
  return textWithHtml.split(divider).map((value, index) => {
    if (index === 0 && keepHtmlInFirstPart) return value.trim();
    return strip(value).trim();
  });
}

export async function parseResponse(response?: Response) {
  const resArrBuf = (await response?.arrayBuffer()) ?? new ArrayBuffer(0);
  const resArr = new Uint8Array(resArrBuf);

  const win1251decoder = new TextDecoder('windows-1251');
  const textWithHtml = win1251decoder.decode(resArr);
  const plainText = strip(textWithHtml).trim();
  return plainText;
}

export interface ChatMessage {
  model?: string;
  role: 'user' | 'assistant';
  content: string;
  templates?: Record<string, DictionaryEntry>;
}

export class QueryRemainderError extends Error {
  constructor(message: string, public remainder: string) {
    super(message);
  }
}

export class OntologyBuildError extends Error {}

function getChatMessages(messages: ChatMessage[]) {
  const cleanMessages = messages.map(({ role, content }) => ({
    role,
    content
  }));
  const maxMessages = 12;
  if (cleanMessages.length <= maxMessages) return cleanMessages;

  const firstUserMessage = cleanMessages.find(
    message => message.role === 'user'
  );
  const recentMessages = cleanMessages.slice(-(maxMessages - 1));
  if (firstUserMessage && !recentMessages.includes(firstUserMessage)) {
    return [firstUserMessage].concat(recentMessages);
  }
  return cleanMessages.slice(-maxMessages);
}

export async function requestRunCommand(cmd: string) {
  if (window.serverData.curcnpt_id == '') {
    throw new Error(
      'Перед выполнением запроса необходимо построить онтологию. Запрос не выполнен'
    );
  }

  if (cmd == '') {
    throw new Error('Команда должна быть непустой. Запрос не выполнен');
  }

  const formData = new FormData();
  formData.append('menu_item', 'CMD_run');
  formData.append('inset', 'CC');
  formData.append('cmd', cmd);
  formData.append('curcnpt_id', window.serverData.curcnpt_id);
  formData.append('user', window.serverData.ontology.author);

  const params = new URLSearchParams();
  for (const pair of formData) {
    params.append(pair[0], String(pair[1]));
  }

  const res = await fetch(`/ezop/exe/editor.exe`, {
    method: 'POST',
    body: params
  });
  const [answerPart = '', restPart = '', logsPart = ''] =
    (await parseResponseWithDivider(res, true)) ?? [];
  const rest = restPart.replace(/\[\d+\]/g, '').trim();
  if (rest != '') {
    throw new QueryRemainderError(
      logsPart.replace(/\[\d+\]/g, '').trim(),
      rest
    );
  }
  return [answerPart, logsPart];
}

export async function requestChatReply(
  messages: ChatMessage[],
  candidates: DictionaryEntry[],
  model: string,
  ontologyText: string,
  signal?: AbortSignal,
  reasoning = false
) {
  const endpoint = window.serverData.llmChatUrl;
  if (!endpoint) {
    throw new Error('Чат с моделью пока не подключён на сервере.');
  }
  if (!candidates.length) {
    throw new Error('В словаре активной среды нет шаблонов.');
  }

  let response: Response;
  let body: string;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      signal,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: getChatMessages(messages),
        model,
        reasoning,
        ontologyText,
        candidates
      })
    });
    body = (await response.text()).trim();
  } catch (error) {
    if (signal && signal.aborted) throw error;
    throw new Error(
      'Не удалось получить ответ от сервера ЭЗОП. Проверьте соединение.'
    );
  }
  const server = 'Сервер ЭЗОП (HTTP ' + response.status + '). ';
  if (!body) throw new Error(server + 'Пустой ответ.');
  let result: { reply?: unknown } | null;
  try {
    result = JSON.parse(body);
  } catch (error) {
    if (/maximum execution time .* exceeded/i.test(body))
      throw new Error(server + 'Превышено время выполнения PHP.');
    throw new Error(
      server +
        (body.startsWith('<')
          ? 'Получен HTML вместо JSON.'
          : 'Некорректный JSON.')
    );
  }
  if (!result || typeof result.reply !== 'string' || !result.reply.trim()) {
    throw new Error(server + 'В JSON отсутствует текст ответа (reply).');
  }
  if (!response.ok) throw new Error(result.reply);
  const labels = /^Использованы шаблоны:[^\n]*/im.exec(result.reply);
  const templates: Record<string, DictionaryEntry> = {};
  for (const label of labels?.[0].match(/\[\d+\]/g) || []) {
    const item = candidates[Number(label.slice(1, -1)) - 1];
    if (item) templates[label] = item;
  }
  return { content: result.reply, templates };
}

async function requestBuildOntologyInternal(
  text: string,
  title: string,
  isBuild: boolean,
  signal?: AbortSignal
) {
  if (text == '' || title == '') {
    throw new Error(
      'Название и текст должны быть непустыми. Построение не выполнено.'
    );
  }
  const inset = 'CC';

  const formData = new FormData();
  formData.append('menu_item', isBuild ? 'CC_build_all' : 'CC_validate_only');
  formData.append('curcnpt_text', text);
  formData.append('inset', inset);
  formData.append('curcnpt_name', title);
  formData.append('curcnpt_id', window.serverData.curcnpt_id);

  const params = new URLSearchParams();
  for (const pair of formData) {
    params.append(pair[0], String(pair[1]));
  }

  const res = await fetch(`/ezop/exe/editor.exe`, {
    method: 'POST',
    body: params,
    signal
  });

  if (!res.ok) throw new Error('Ядро не ответило. HTTP ' + res.status);
  const parsed = await parseResponseWithDivider(res);
  if (
    !isBuild &&
    (parsed.length !== 2 ||
      !/curcnpt_id:\s*\d+\s*$/.test(parsed[1]) ||
      /PROGRAM ERROR/i.test(parsed[1]))
  ) {
    throw new Error('Не удалось получить результат проверки от ядра.');
  }
  if (parsed.length < 2) {
    throw new Error(parsed[0] || 'Сервер вернул ответ в неизвестном формате.');
  }
  if (parsed[0] != '') {
    const err = new OntologyBuildError();
    err.name = parsed[0].replace(/\[\d+\]/g, '').trim();
    err.message = parsed[1].replace(/\[\d+\]/g, '').trim();
    throw err;
  }
  if (
    isBuild &&
    (parsed.length !== 2 ||
      /PROGRAM ERROR/i.test(parsed[1]) ||
      !parsed[1].endsWith('curcnpt_id: ' + window.serverData.curcnpt_id))
  )
    throw new Error('Ядро не подтвердило построение этой онтологии.');
  return parsed[1];
}

export async function requestPublishOntology(text: string, title: string) {
  const body = new URLSearchParams();
  body.set('curcnpt_id', window.serverData.curcnpt_id);
  body.set('curcnpt_name', title);
  body.set('curcnpt_text', text);
  const response = await fetch('../publish.php', {
    method: 'POST',
    headers: { 'X-Ezop-Publish': '1' },
    body
  });
  const result = await response.json();
  if (!response.ok || !Number.isSafeInteger(result.nid) || result.nid <= 0)
    throw new Error(result.error || 'Drupal не подтвердил публикацию.');
  return result.nid;
}

export async function requestBuildOntology(text: string, title: string) {
  return requestBuildOntologyInternal(text, title, true);
}

export async function requestValidateOntology(
  text: string,
  title: string,
  signal?: AbortSignal
) {
  return requestBuildOntologyInternal(text, title, false, signal);
}

async function requestSaveProlog(text: string, title: string, inset: string) {
  const formData = new FormData();
  formData.append('menu_item', 'CC_save');
  formData.append('inset', inset);
  formData.append('curcnpt_text', text);
  formData.append('curcnpt_name', title);
  formData.append('env_id', window.serverData.ontology.env_id);
  formData.append('group', window.serverData.ontology.group_id);
  formData.append('user', window.serverData.ontology.author);

  const params = new URLSearchParams();
  for (const pair of formData) {
    params.append(pair[0], String(pair[1]));
  }

  const res = await fetch(`/ezop/exe/editor.exe`, {
    method: 'POST',
    body: params
  });
  if (!res.ok) throw new Error('Ядро не ответило. HTTP ' + res.status + '.');
  const parsed = await parseResponseWithDivider(res);
  if (parsed[0] != '') {
    parsed[0] = parsed[0].trim();
    throw new Error(parsed.join(','));
  }
  const id = parsed.length === 2 && /curcnpt_id:\s*(\d+)\s*$/.exec(parsed[1]);
  if (!id) throw new Error('Ядро не выдало ID черновика.');
  window.serverData['curcnpt_id'] = id[1];
  return parsed[1];
}

async function requestSaveDrupal(text: string, title: string) {
  const formData = new FormData();
  formData.append('menu_item', 'SaveDraft');
  formData.append('curcnpt_text', text);
  formData.append('curcnpt_name', title);
  formData.append('curcnpt_id', window.serverData.curcnpt_id);
  formData.append('env_id', window.serverData.ontology.env_id);

  const params = new URLSearchParams();
  for (const pair of formData) {
    params.append(pair[0], String(pair[1]));
  }

  const res = await fetch(
    `../proc_data.php?group=${window.serverData.ontology.group_id || ''}`,
    {
      method: 'POST',
      body: params
    }
  );
  if (!res.ok)
    throw new Error(
      'Не удалось сохранить черновик на сервере (HTTP ' + res.status + ').'
    );
  const resStr = await res.text();
  const result = resStr
    .split('<html>')[0]
    .trim()
    .replace(/(<([^>]+)>)/gi, '');
  if (!/^\d+Draft saved/.test(result)) {
    throw new Error('Сервер не подтвердил сохранение черновика.');
  }
  return result;
}

export async function requestSaveOntology(
  text: string,
  title: string,
  inset: string
) {
  if (title == '') {
    throw new Error('Название должно быть непустым. Сохранение не выполнено.');
  }

  if (window.serverData.curcnpt_id == '') {
    const resProlog = await requestSaveProlog(text, title, inset);
    const resDrupal = await requestSaveDrupal(text, title);
    const result = resProlog + '\n' + resDrupal;
    return result;
  }
  return await requestSaveDrupal(text, title);
}
