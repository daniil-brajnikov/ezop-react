import InsertActions from '../InsertActions/InsertActions';
import React, {
  FC,
  useEffect,
  FormEvent,
  KeyboardEvent,
  useRef,
  useState
} from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import styles from './style.scss';
import { Ace } from 'ace-builds';
import { Answer, Snapshot, insertion, generate, limit } from './validation';
import { dictionaryFsa } from '../../redux/modules/dictionary';
import { AppDispatch, RootState } from '../../redux/types';

const models = [
  'GigaChat-3-Ultra',
  'GLM-4.7-Flash',
  'Qwen3.8-27B',
  'DeepSeek-V4.1-Flash'
];

const ChatWidget: FC<{ editor: React.RefObject<Ace.Editor> }> = ({
  editor
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const { items, templatesStatus } = useSelector(
    (state: RootState) => state.dictionary
  );
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [messages, setMessages] = useState<Answer[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [model, setModel] = useState(models[0]);
  const [reasoningByModel, setReasoningByModel] = useState<
    Record<string, boolean>
  >({});
  const reasoning = reasoningByModel[model] ?? false;
  const [choosing, setChoosing] = useState(false);
  const modelButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState('');

  const store = useStore<RootState>();
  const saved = useSelector(() => Boolean(window.serverData.curcnpt_id));
  const active = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState('');
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = feed.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, progress, error, open]);
  useEffect(() => () => active.current?.abort(), []);

  const snapshot = (): Snapshot => {
    const ace = editor.current;
    if (!ace) throw new Error('Редактор ещё не готов.');
    const doc = ace.getSession().getDocument();
    return {
      text: ace.getValue(),
      offset: doc.positionToIndex(ace.getCursorPosition()),
      title: store.getState().ontology.name,
      id: window.serverData.curcnpt_id
    };
  };

  const run = async (operation: (signal: AbortSignal) => Promise<void>) => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError('');
    setSending(true);
    let completed = false;
    try {
      await operation(controller.signal);
      completed = true;
    } catch (err) {
      if (!controller.signal.aborted)
        setError(err.message || 'Ошибка проверки.');
    } finally {
      if (controller.signal.aborted || !completed) {
        setMessages(messages);
        setDraft(draft);
      }
      setSending(false);
      setProgress('');
      active.current = null;
    }
  };

  const insert = (message: Answer) => {
    const ace = editor.current;
    if (
      !ace ||
      !message.fragment ||
      message.inserted ||
      ace.getReadOnly() ||
      !window.serverData.ontology.isDraft ||
      store.getState().operation ||
      active.current
    )
      return;

    setError('');
    const { addition } = insertion(snapshot(), message.fragment);
    const position = ace.getCursorPosition();
    ace.clearSelection();
    const end = ace
      .getSession()
      .getDocument()
      .insert(position, addition);
    ace.moveCursorToPosition(end);
    setMessages(list =>
      list.map(item => (item === message ? { ...item, inserted: true } : item))
    );
    setOpen(false);
    ace.focus();
  };

  const sendMessage = (
    event: FormEvent<HTMLFormElement> | KeyboardEvent<HTMLTextAreaElement>
  ) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || templatesStatus !== 'ready') return;
    const next = messages.concat({ role: 'user', content });
    setMessages(next);
    setDraft('');
    run(async signal => {
      const result = await generate(
        next,
        items,
        model,
        snapshot(),
        signal,
        setProgress,
        reasoning
      );
      if (!signal.aborted) setMessages(next.concat(result));
    });
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (draft.trim() && !sending) {
        sendMessage(event);
      }
    }
  };

  const renderReferences = (part: string, message: Answer) => {
    if (!message.templates) return part;
    return part.split(/(^Использованы шаблоны:[^\n]*)/gim).map((line, i) =>
      i % 2 === 0
        ? line
        : line.split(/(\[\d+\])/g).map((label, j) => {
            const template = message.templates?.[label];
            if (!template || j % 2 === 0) return label;
            return (
              <button
                key={j}
                className={styles.reference}
                type="button"
                title={template.name}
                disabled={templatesStatus !== 'ready'}
                onClick={() => {
                  dispatch(dictionaryFsa.openDictionary());
                  const item = items.find(
                    entry =>
                      entry.name === template.name &&
                      entry.description === template.description
                  );
                  dispatch(dictionaryFsa.selectItem(item ?? template));
                  setOpen(false);
                }}
              >
                {label}
              </button>
            );
          })
    );
  };

  const togglePanel = () => {
    if (!open) setHasOpened(true);
    setOpen(!open);
  };

  const panelState = open
    ? styles.open
    : hasOpened
    ? styles.closed
    : styles.hidden;

  return (
    <div className={styles.widget}>
      <section
        className={`${styles.panel} ${panelState}`}
        aria-label="Помощник по онтологиям"
        aria-hidden={!open}
      >
        <header className={styles.header}>
          <strong>Помощник ЭЗОП</strong>
          <button
            className={styles.close}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Свернуть чат"
          >
            −
          </button>
        </header>
        <div ref={feed} className={styles.messages} aria-live="polite">
          {!saved && (
            <div role="status">
              Для проверки определений один раз сохраните новый черновик.
            </div>
          )}
          {messages.length === 0 && (
            <div className={styles.welcome}>
              Задайте вопрос по онтологии. Модель получит словарь и весь текст
              редактора, включая несохранённые изменения.
            </div>
          )}
          {messages.map((message, index) => (
            <div
              key={index}
              className={
                message.role === 'user'
                  ? styles.userMessage
                  : styles.assistantMessage
              }
            >
              {message.model && <small>{message.model}</small>}
              {message.content
                .split('```')
                .map((part, i) =>
                  i % 2 ? (
                    <pre key={i}>{part.replace(/^ezop\s*\n/i, '').trim()}</pre>
                  ) : (
                    renderReferences(part, message)
                  )
                )}
              {message.fragment && (
                <>
                  <small>
                    {message.validation === 'skipped'
                      ? 'Вопросы без проверки'
                      : message.validation === 'definitions'
                      ? 'Проверены только определения'
                      : 'Проверено ядром'}{' '}
                    · попытка {message.attempts} из {limit}
                  </small>
                  {message.inserted && <small>Вставлено</small>}
                  <InsertActions
                    text={message.fragment}
                    textDisabled={sending || message.inserted}
                    onInsert={() => insert(message)}
                  />
                </>
              )}
              {message.problem && (
                <div className={styles.error}>
                  Проверка не пройдена · попытка {message.attempts} из {limit}
                  <details open>
                    <summary>Подробнее</summary>
                    {message.problem}
                  </details>
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className={styles.typing}>
              {progress}
              <button type="button" onClick={() => active.current?.abort()}>
                Остановить
              </button>
            </div>
          )}
          {error && <div className={styles.error}>{error}</div>}
          {templatesStatus === 'loading' && (
            <div role="status">подождите, загружаются шаблоны</div>
          )}
          {templatesStatus === 'error' && (
            <div role="alert">
              Не удалось загрузить шаблоны.{' '}
              <button type="button" onClick={window.retryTemplates}>
                Повторить
              </button>
            </div>
          )}
        </div>
        <form className={styles.composer} onSubmit={sendMessage}>
          <textarea
            disabled={sending || templatesStatus !== 'ready'}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Что вы хотите записать на ЭЗОП?"
            aria-label="Сообщение помощнику"
            rows={2}
          />
          <div
            className={styles.picker}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setChoosing(false);
              }
            }}
            onKeyDown={event => {
              if (choosing && event.key === 'Escape') {
                event.stopPropagation();
                setChoosing(false);
                modelButton.current?.focus();
              }
            }}
          >
            <button
              type="button"
              ref={modelButton}
              disabled={sending}
              aria-expanded={choosing}
              aria-label={`Модель помощника: ${model}`}
              onClick={() => setChoosing(!choosing)}
            >
              {model}
            </button>
            {choosing && (
              <div role="group" aria-label="Выберите модель">
                {models.map(name => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={model === name}
                    onClick={() => {
                      setModel(name);
                      setChoosing(false);
                      modelButton.current?.focus();
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <label title="Модель может отвечать дольше">
            <input
              type="checkbox"
              checked={reasoning}
              disabled={sending}
              onChange={event =>
                setReasoningByModel({
                  ...reasoningByModel,
                  [model]: event.target.checked
                })
              }
            />
            Рассуждения
          </label>
          <button
            type="submit"
            disabled={!draft.trim() || sending || templatesStatus !== 'ready'}
            aria-label="Отправить сообщение"
          >
            ↑
          </button>
        </form>
      </section>
      <button
        className={styles.launcher}
        type="button"
        disabled
        onClick={togglePanel}
        aria-label={open ? 'Свернуть чат' : 'Открыть чат'}
        aria-expanded={open}
        title="Помощник по онтологиям"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.2a2.5 2.5 0 0 1-2-2.3z" />
          <path d="M8 8h8M8 11.5h5" />
        </svg>
      </button>
    </div>
  );
};

export default ChatWidget;
