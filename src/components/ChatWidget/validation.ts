import { DictionaryEntry } from '../../global';
import {
  ChatMessage,
  OntologyBuildError,
  requestChatReply,
  requestValidateOntology
} from '../../redux/helpers/request';

export interface Snapshot {
  text: string;
  offset: number;
  title: string;
  id: string;
}

export interface Answer extends ChatMessage {
  fragment?: string;
  attempts?: number;
  problem?: string;
  inserted?: boolean;
}

export function insertion({ text, offset }: Snapshot, fragment: string) {
  const before = text.slice(0, offset);
  const after = text.slice(offset);
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const addition =
    (before && !before.endsWith('\n') ? newline : '') +
    fragment.replace(/\r?\n/g, newline) +
    (after && !/^\r?\n/.test(after) ? newline : '');
  return { addition, combined: before + addition + after };
}

export async function validate(
  snapshot: Snapshot,
  text: string,
  signal: AbortSignal
) {
  if (!snapshot.id)
    throw new Error('Для проверки сначала сохраните новый черновик.');
  if (snapshot.id !== window.serverData.curcnpt_id)
    throw new Error('Онтология изменилась. Повторите запрос.');
  const check = new AbortController();
  const cancel = () => check.abort();
  if (signal.aborted) cancel();
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 60000);
  try {
    await requestValidateOntology(text, snapshot.title, check.signal);
  } catch (error) {
    if (check.signal.aborted)
      throw new Error('Проверка прервана или заняла больше минуты.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

// В диагностике оставляем только отклонённый фрагмент и последние сообщения ядра.
function feedback(error: OntologyBuildError, fragment: string, suffix: string) {
  const rest = error.name.replace(/\r/g, '').trim();
  const tail = suffix.replace(/\r/g, '').trim();
  const part =
    tail && rest.endsWith(tail) ? rest.slice(0, -tail.length).trim() : rest;
  const rejected = part && fragment.includes(part) ? part : fragment;
  const diagnostic =
    error.message.split('Команда выполнена успешно.').pop() || '';
  const lines = diagnostic
    .split('\n')
    .filter(line => !/curcnpt_id:|[a-z]:[\\/]/i.test(line) && line.trim());
  return (
    'Ядро отклонило предложенный текст.\n\nНеобработанный остаток:\n' +
    rejected.slice(0, 900) +
    '\n\nДиагностика ядра:\n' +
    lines.join('\n').slice(-1000) +
    '\n\nПроверь первое необработанное предложение.\n' +
    'Пересмотри выбор шаблона и типы его аргументов.\n' +
    'Исправь причину ошибки. Не повторяй отклонённый вариант без изменений.\n' +
    'Верни весь исправленный фрагмент, включая ранее принятые предложения.'
  );
}

export const limit = 5;

export async function generate(
  history: ChatMessage[],
  items: DictionaryEntry[],
  model: string,
  snapshot: Snapshot,
  signal: AbortSignal,
  progress: (text: string) => void
): Promise<Answer> {
  let messages = history;
  let originalChecked = !snapshot.text.trim();
  let last: Answer | undefined;
  for (let attempt = 1; attempt <= limit; attempt++) {
    const count = attempt + ' из ' + limit;
    progress((attempt === 1 ? 'Помощник отвечает… ' : 'Исправляю… ') + count);
    if (signal.aborted) throw new Error('Остановлено');
    let reply;
    try {
      reply = await requestChatReply(
        messages,
        items,
        model,
        snapshot.text,
        signal
      );
    } catch (error) {
      if (signal.aborted) throw error;
      const message = 'Попытка ' + count + '. ' + error.message;
      if (!last) throw new Error(message);
      return { ...last, problem: message + '\n' + last.problem };
    }
    const answer: Answer = { role: 'assistant', model, ...reply };
    const fences = reply.content.split('```');
    const match =
      fences.length === 3 && /^ezop[ \t]*\r?\n([\s\S]+)$/i.exec(fences[1]);
    const fragment = match && match[1].trim();
    let correction =
      'Верни весь предложенный текст в одном блоке ```ezop без номеров внутри блока.';
    if (!fragment) {
      if (
        fences.length === 1 &&
        !/^Использованы шаблоны:/im.test(reply.content)
      )
        return answer;
      last = {
        ...answer,
        problem: 'Не удалось выделить один блок ezop.',
        attempts: attempt
      };
    } else {
      answer.attempts = attempt;
      progress('Проверяю в ядре… ' + count);
      try {
        await validate(
          snapshot,
          insertion(snapshot, fragment).combined,
          signal
        );
        return { ...answer, fragment };
      } catch (error) {
        if (signal.aborted) throw error;
        if (!(error instanceof OntologyBuildError))
          return { ...answer, problem: error.message };
        last = { ...answer, problem: error.message };
        if (!originalChecked) {
          progress('Проверяю исходный текст редактора…');
          try {
            await validate(snapshot, snapshot.text, signal);
            originalChecked = true;
          } catch (baseError) {
            if (signal.aborted) throw baseError;
            const source =
              baseError instanceof OntologyBuildError
                ? 'Ошибка уже есть в исходном тексте редактора.\n'
                : '';
            return { ...answer, problem: source + baseError.message };
          }
        }
        correction = feedback(
          error,
          fragment,
          snapshot.text.slice(snapshot.offset)
        );
      }
    }
    if (attempt === limit) return last;
    if (new TextEncoder().encode(answer.content).length > 15000) {
      return {
        ...last,
        problem: 'Ответ слишком длинный для исправления. Сократите задание.'
      };
    }
    messages = history.concat(answer, { role: 'user', content: correction });
  }
  throw new Error('Лимит попыток исчерпан.');
}
