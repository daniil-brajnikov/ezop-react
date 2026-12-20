import React, { FC, FormEvent, KeyboardEvent, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './style.scss';
import { ChatMessage, requestChatReply } from '../../redux/helpers/request';
import { dictionaryFsa } from '../../redux/modules/dictionary';
import { AppDispatch, RootState } from '../../redux/types';

const models = [
  'GigaChat-3-Ultra',
  'GLM-4.7-Flash',
  'Qwen3.8-27B',
  'DeepSeek-V4.1-Flash'
];

const ChatWidget: FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { items, templatesStatus } = useSelector(
    (state: RootState) => state.dictionary
  );
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [model, setModel] = useState(models[0]);
  const [choosing, setChoosing] = useState(false);
  const modelButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState('');

  const sendMessage = async (
    event: FormEvent<HTMLFormElement> | KeyboardEvent<HTMLTextAreaElement>
  ) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending || templatesStatus !== 'ready') return;

    const nextMessages = messages.concat({ role: 'user', content });
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setSending(true);

    try {
      const reply = await requestChatReply(nextMessages, items, model);
      setMessages(
        nextMessages.concat({
          role: 'assistant',
          model,
          ...reply
        })
      );
    } catch (err) {
      setError(err.message || 'Не удалось связаться с помощником.');
    } finally {
      setSending(false);
    }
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
        <div className={styles.messages} aria-live="polite">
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
              {message.content}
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
          {sending && <div className={styles.typing}>Помощник отвечает…</div>}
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
