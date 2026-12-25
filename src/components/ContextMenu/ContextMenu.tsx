import React, { FC, useRef, useState } from 'react';
import { Ace } from 'ace-builds';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/types';
import Button from '../Button/Button';
import chat from '../ChatWidget/style.scss';
import styles from './style.scss';
import { makeContext } from './context';

const ContextMenu: FC<{ editor: React.RefObject<Ace.Editor | null> }> = ({
  editor
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const { items, templatesStatus } = useSelector(
    (s: RootState) => s.dictionary
  );
  const title = useSelector((s: RootState) => s.ontology.name);
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');

  const copy = async (value: string) => {
    setManual('');
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Скопировано в буфер обмена.');
    } catch {
      setNotice(
        'Не удалось скопировать автоматически. Выделите текст и нажмите Ctrl+C.'
      );
      setManual(value);
    }
  };

  const exportContext = (download: boolean) => {
    if (!editor.current) return setNotice('Редактор ещё не готов.');
    const content = makeContext(title, editor.current.getValue(), items);
    if (!download) return copy(content);
    setManual('');
    setNotice('');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([content], { type: 'text/markdown;charset=utf-8' })
    );
    link.download = 'ezop-context.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };

  const ready = templatesStatus === 'ready' && items.length > 0;
  return (
    <>
      <Button
        className={styles.trigger}
        title="Контекст для внешнего ИИ"
        onClick={() => {
          setNotice('');
          setManual('');
          dialog.current?.showModal();
        }}
      >
        ИИ
      </Button>
      <dialog
        className={styles.panel}
        ref={dialog}
        aria-labelledby="context-heading"
      >
        <div className={chat.header}>
          <strong id="context-heading">Контекст для внешнего ИИ</strong>
          <button
            type="button"
            className={chat.close}
            aria-label="Закрыть"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className={styles.body}>
          <p>
            Контекст включает словарь и текущий текст онтологии, в том числе
            несохранённые изменения.
          </p>
          <button
            type="button"
            disabled={!ready}
            onClick={() => exportContext(false)}
          >
            Скопировать контекст
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={!ready}
            onClick={() => exportContext(true)}
          >
            Скачать контекст (.md)
          </button>
          {!ready &&
            (templatesStatus === 'loading' ? (
              'Загружаются шаблоны…'
            ) : (
              <button type="button" onClick={window.retryTemplates}>
                Нет шаблонов. Загрузить повторно
              </button>
            ))}
          {notice && <span role="status">{notice}</span>}
          {manual && (
            <textarea
              rows={6}
              readOnly
              aria-label="Текст для копирования"
              value={manual}
              onFocus={e => e.target.select()}
            />
          )}
        </div>
      </dialog>
    </>
  );
};

export default ContextMenu;
