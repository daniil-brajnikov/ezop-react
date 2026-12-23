import React, { FC, useEffect, useRef, useState } from 'react';
import { Ace } from 'ace-builds';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/types';
import { OntologyBuildError } from '../../redux/helpers/request';
import CopyIcon from '../../icons/Copy.svg';
import DownloadIcon from '../../icons/Download.svg';
import Button from '../Button/Button';
import InsertActions from '../InsertActions/InsertActions';
import {
  correctionRequest,
  insertion,
  validateFragment
} from '../ChatWidget/validation';
import chat from '../ChatWidget/style.scss';
import styles from './style.scss';
import { makeContext, replyFragment } from './context';

const ContextMenu: FC<{ editor: React.RefObject<Ace.Editor> }> = ({
  editor
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const { items, templatesStatus } = useSelector(
    (s: RootState) => s.dictionary
  );
  const title = useSelector((s: RootState) => s.ontology.name);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState('');
  const [manual, setManual] = useState('');
  const [reply, setReply] = useState('');
  const [correction, setCorrection] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const replyRevision = useRef(0);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const handleClose = () => active.current?.abort();
    node.addEventListener('close', handleClose);
    return () => {
      node.removeEventListener('close', handleClose);
      active.current?.abort();
    };
  }, []);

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

  const fragment = replyFragment(reply);

  const insertIntoText = () => {
    const ace = editor.current;
    if (
      !ace ||
      !fragment ||
      ace.getReadOnly() ||
      !window.serverData.ontology.isDraft
    )
      return;
    const position = ace.getCursorPosition();
    const doc = ace.getSession().getDocument();
    const plan = insertion(
      {
        text: ace.getValue(),
        offset: doc.positionToIndex(position),
        title,
        id: window.serverData.curcnpt_id
      },
      fragment
    );
    ace.clearSelection();
    const end = doc.insert(position, plan.addition);
    ace.moveCursorToPosition(end);
    dialog.current?.close();
    ace.focus();
  };

  const check = async () => {
    if (active.current) return;
    setManual('');
    setNotice('');
    setCorrection('');
    if (!fragment) return setResult('Вставьте ответ внешнего чата.');
    if (!title.trim()) return setResult('Укажите название онтологии.');
    const ace = editor.current;
    if (!ace) return setResult('Редактор ещё не готов.');
    const doc = ace.getSession().getDocument();
    const snapshot = {
      text: ace.getValue(),
      offset: doc.positionToIndex(ace.getCursorPosition()),
      title,
      id: window.serverData.curcnpt_id
    };
    const controller = new AbortController();
    const revision = replyRevision.current;
    active.current = controller;
    setBusy(true);
    setResult('');
    try {
      const checked = await validateFragment(
        snapshot,
        fragment,
        controller.signal
      );
      if (!checked)
        setResult('В ответе только вопросы. Проверять в ядре нечего.');
      else setResult('Ядро приняло текст ответа. Изменения не сохранены.');
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult(
          error instanceof OntologyBuildError
            ? ['Ошибка проверки', error.name, error.message]
                .filter(Boolean)
                .join('\n')
            : error.message
        );
        if (revision === replyRevision.current)
          setCorrection(correctionRequest(error, snapshot, fragment));
      }
    } finally {
      active.current = null;
      setBusy(false);
    }
  };

  const ready = templatesStatus === 'ready' && items.length > 0;
  return (
    <>
      <button
        className={chat.launcher + ' ' + styles.trigger}
        type="button"
        aria-haspopup="dialog"
        title="Контекст для ИИ и проверка ответа модели"
        onClick={() => {
          setNotice('');
          setManual('');
          setResult('');
          setReply('');
          setCorrection('');
          replyRevision.current += 1;
          dialog.current?.showModal();
        }}
      >
        ИИ
      </button>
      <dialog
        className={styles.panel}
        ref={dialog}
        aria-labelledby="context-heading"
      >
        <div className={chat.header}>
          <strong id="context-heading">Инструменты для ИИ</strong>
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
          <div className={styles.contextActions}>
            <Button
              title="Скопировать контекст"
              isDisabled={!ready}
              onClick={() => exportContext(false)}
            >
              <CopyIcon width={24} />
            </Button>
            <Button
              title="Скачать контекст (.md)"
              isDisabled={!ready}
              onClick={() => exportContext(true)}
            >
              <DownloadIcon width={24} />
            </Button>
          </div>
          {!ready &&
            (templatesStatus === 'loading' ? (
              'Загружаются шаблоны…'
            ) : (
              <button type="button" onClick={window.retryTemplates}>
                Нет шаблонов. Загрузить повторно
              </button>
            ))}
          <textarea
            rows={4}
            value={reply}
            onChange={event => {
              setReply(event.target.value);
              if (manual && manual === correction) {
                setManual('');
                setNotice('');
              }
              setCorrection('');
              replyRevision.current += 1;
            }}
            aria-label="Ответ модели"
            placeholder="Вставьте ответ внешнего чата"
          />
          <div className={styles.checkActions}>
            <button type="button" disabled={busy} onClick={check}>
              {busy ? 'Проверяем…' : 'Проверить'}
            </button>
            <button
              type="button"
              disabled={!result}
              onClick={() => copy(result)}
            >
              Скопировать диагностику
            </button>
          </div>
          {result && <pre role="status">{result}</pre>}
          <button
            type="button"
            disabled={!correction || busy}
            onClick={() => copy(correction)}
          >
            Скопировать запрос на исправление
          </button>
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
          <InsertActions text={fragment} onInsert={insertIntoText} />
        </div>
      </dialog>
    </>
  );
};

export default ContextMenu;
