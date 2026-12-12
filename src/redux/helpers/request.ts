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
  role: 'user' | 'assistant';
  content: string;
  templates?: string[];
}

class OntologyBuildError extends Error {}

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
    throw new Error(logsPart.replace(/\[\d+\]/g, '').trim());
  }
  return [answerPart, logsPart];
}

export async function requestChatReply(messages: ChatMessage[]) {
  const endpoint = window.serverData.llmChatUrl;
  if (!endpoint) {
    throw new Error('Чат с моделью пока не подключён на сервере.');
  }
  const templates = window.serverData.templates.slice();
  if (!templates.length) {
    throw new Error('В словаре активной среды нет шаблонов.');
  }
  const descriptions = window.serverData.templateDescriptions;
  if (!descriptions) throw new Error('Словарь ещё не загружен.');
  const candidates = templates.map(name => ({
    name,
    description: descriptions[name]
  }));

  const response = await fetch(endpoint, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: getChatMessages(messages),
      candidates
    })
  });
  let result: { reply?: unknown } | null;
  try {
    result = (await response.json()) as { reply?: unknown } | null;
  } catch (err) {
    if (!response.ok) throw new Error('Сервер не смог обработать сообщение.');
    throw new Error('Сервер вернул ответ в неизвестном формате.');
  }
  if (!response.ok) {
    throw new Error(
      result && typeof result.reply === 'string'
        ? result.reply
        : 'Сервер не смог обработать сообщение.'
    );
  }
  if (!result || typeof result.reply !== 'string') {
    throw new Error('Сервер вернул ответ в неизвестном формате.');
  }
  const references = (result.reply.match(/\[\d+\]/g) || [])
    .map(reference => templates[Number(reference.slice(1, -1)) - 1])
    .filter(Boolean);
  return { content: result.reply, templates: Array.from(new Set(references)) };
}

async function requestBuildOntologyInternal(
  text: string,
  title: string,
  saveIfNew: boolean
) {
  if (text == '' || title == '') {
    throw new Error(
      'Название и текст должны быть непустыми. Построение не выполнено.'
    );
  }
  const inset = 'CC';
  if (saveIfNew && window.serverData.curcnpt_id == '') {
    // eslint-disable-next-line @typescript-eslint/no-use-before-define
    await requestSaveOntology(text, title, inset);
  }

  const formData = new FormData();
  formData.append('menu_item', saveIfNew ? 'CC_build_all' : 'CC_validate_only');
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
    body: params
  });

  const parsed = await parseResponseWithDivider(res);
  console.log(parsed);
  if (parsed.length < 2) {
    throw new Error(parsed[0] || 'Сервер вернул ответ в неизвестном формате.');
  }
  if (parsed[0] != '') {
    const err = new OntologyBuildError();
    err.name = parsed[0].replace(/\[\d+\]/g, '').trim();
    err.message = parsed[1].replace(/\[\d+\]/g, '').trim();
    throw err;
  }
  return parsed[1];
}

export async function requestBuildOntology(text: string, title: string) {
  return requestBuildOntologyInternal(text, title, true);
}

export async function requestValidateOntology(text: string, title: string) {
  return requestBuildOntologyInternal(text, title, false);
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
  const parsed = await parseResponseWithDivider(res);
  if (parsed[0] != '') {
    parsed[0] = parsed[0].trim();
    throw new Error(parsed.join(','));
  }
  window.serverData['curcnpt_id'] = parsed[1].split('curcnpt_id: ')[1];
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
    `../proc_data.php?group=${window.serverData.ontology.group_id}`,
    {
      method: 'POST',
      body: params
    }
  );
  const resStr = await res.text();
  return resStr
    .split('<html>')[0]
    .trim()
    .replace(/(<([^>]+)>)/gi, '');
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
