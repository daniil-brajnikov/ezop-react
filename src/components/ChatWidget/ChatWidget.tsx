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
import {
  Answer,
  Snapshot,
  insertion,
  validate,
  generate,
  limit
} from './validation';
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
    try {
      await operation(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted)
        setError(err.message || 'Ошибка проверки.');
    } finally {
      setSending(false);
      setProgress('');
      active.current = null;
    }
  };

  const insert = (message: Answer) =>
    run(async signal => {
      const ace = editor.current;
      if (!ace || !message.fragment || message.inserted || ace.getReadOnly())
        return;
      const current = snapshot();
      const plan = insertion(current, message.fragment);
      setProgress('Проверяю место вставки…');
      await validate(current, plan.combined, signal);
      if (signal.aborted) return;
      const now = snapshot();
      if (
        ace !== editor.current ||
        ace.getReadOnly() ||
        !window.serverData.ontology.isDraft ||
        store.getState().operation ||
        current.id !== now.id ||
        current.title !== now.title ||
        current.text !== now.text ||
        current.offset !== now.offset
      ) {
        throw new Error(
          'Редактор изменился во время проверки. Повторите вставку.'
        );
      }
      const position = ace.getCursorPosition();
      ace.clearSelection();
      const end = ace
        .getSession()
        .getDocument()
        .insert(position, plan.addition);
      ace.moveCursorToPosition(end);
      setMessages(list =>
        list.map(item =>
          item === message ? { ...item, inserted: true } : item
        )
      );
      setOpen(false);
      ace.focus();
    });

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
        setProgress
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
              Для проверки и вставки один раз сохраните новый черновик.
            </div>
          )}
          {messages.length === 0 && (
            <div className={styles.welcome}>
              Задайте вопрос по доступным шаблонам из словаря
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
                    part
                  )
                )}
              {message.fragment && (
                <>
                  <small>
                    Проверено ядром · попытка {message.attempts} из {limit}
                  </small>
                  {message.inserted ? (
                    <small>Вставлено</small>
                  ) : window.serverData.ontology.isDraft ? (
                    <button
                      className={styles.apply}
                      type="button"
                      disabled={sending}
                      onClick={() => insert(message)}
                    >
                      Вставить в редактор
                    </button>
                  ) : (
                    <small>Для вставки откройте черновик</small>
                  )}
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
              {message.templates?.map((template, index) => (
                <button
                  key={index}
                  className={styles.apply}
                  type="button"
                  title="Показать описание в словаре"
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
                  {template.name}
                </button>
              ))}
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
            disabled={templatesStatus !== 'ready'}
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
