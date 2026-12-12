import React, { FC, FormEvent, KeyboardEvent, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './style.scss';
import { ChatMessage, requestChatReply } from '../../redux/helpers/request';
import {
  dictionaryFsa,
  setItemDescription
} from '../../redux/modules/dictionary';
import { AppDispatch, RootState } from '../../redux/types';

const ChatWidget: FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const templatesStatus = useSelector(
    (state: RootState) => state.dictionary.templatesStatus
  );
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [dictionaryProgress, setDictionaryProgress] = useState('');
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
      const reply = await requestChatReply(nextMessages, (loaded, total) => {
        setDictionaryProgress(
          loaded < total ? 'Загрузка словаря: ' + loaded + ' из ' + total : ''
        );
      });
      setMessages(
        nextMessages.concat({
          role: 'assistant',
          ...reply
        })
      );
    } catch (err) {
      setError(err.message || 'Не удалось связаться с помощником.');
    } finally {
      setDictionaryProgress('');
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
          <div>
            <strong>Помощник ЭЗОП</strong>
            <span>Подсказки по шаблонам</span>
          </div>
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
              Спросите, как записать что-нибудь на ЭЗОП. Например: «Как
              написать, что в команде есть игроки?»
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
              {message.content}
              {message.templates?.map(template => (
                <button
                  key={template}
                  className={styles.apply}
                  type="button"
                  title="Показать описание в словаре"
                  onClick={() => {
                    dispatch(dictionaryFsa.openDictionary());
                    dispatch(setItemDescription(template));
                    setOpen(false);
                  }}
                >
                  {template}
                </button>
              ))}
            </div>
          ))}
          {sending && (
            <div className={styles.typing}>
              {dictionaryProgress || 'Помощник отвечает…'}
            </div>
          )}
          {error && <div className={styles.error}>{error}</div>}
          {templatesStatus === 'loading' && (
            <div role="status">Загрузка шаблонов…</div>
          )}
          {templatesStatus === 'error' && (
            <div role="alert">
              Не удалось загрузить шаблоны. Обновите страницу.
            </div>
          )}
        </div>
        <form className={styles.composer} onSubmit={sendMessage}>
          <textarea
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Что вы хотите записать на ЭЗОП?"
            aria-label="Сообщение помощнику"
            rows={2}
          />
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
