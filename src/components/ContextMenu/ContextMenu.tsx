import React, { FC, useEffect, useRef, useState } from 'react';
import { Ace } from 'ace-builds';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/types';
import DownloadIcon from '../../icons/Download.svg';
import styles from './style.scss';
import { makeContext } from './context';

const ContextMenu: FC<{ editor: React.RefObject<Ace.Editor | null> }> = ({
  editor
}) => {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { items, templatesStatus } = useSelector(
    (s: RootState) => s.dictionary
  );
  const title = useSelector((s: RootState) => s.ontology.name);
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 1800);
    return () => clearTimeout(timer);
  }, [notice]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const copy = async (value: string) => {
    setManual('');
    try {
      await navigator.clipboard.writeText(value);
      setNotice('Скопировано');
    } catch {
      setManual(value);
    }
  };

  const exportContext = (download: boolean) => {
    close();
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
  const loading = templatesStatus === 'loading';
  return (
    <div
      ref={root}
      className={styles.root}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) close();
      }}
    >
      <button
        type="button"
        ref={trigger}
        className={styles.trigger}
        title="Контекст для внешнего ИИ"
        aria-label="Контекст для внешнего ИИ"
        aria-expanded={open}
        aria-controls="context-actions"
        onClick={() => {
          setNotice('');
          setManual('');
          setOpen(!open);
        }}
      >
        {notice === 'Скопировано' ? '✓' : 'ИИ'}
      </button>
      <div id="context-actions" className={styles.panel} aria-hidden={!open}>
        {ready ? (
          <>
            <button
              type="button"
              title="Скопировать контекст"
              aria-label="Скопировать контекст"
              disabled={!open}
              onClick={() => exportContext(false)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                aria-hidden="true"
              >
                <rect x="8" y="8" width="14" height="14" rx="2" />
                <path d="M5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
            <button
              type="button"
              title="Скачать контекст (.md)"
              aria-label="Скачать контекст (.md)"
              disabled={!open}
              onClick={() => exportContext(true)}
            >
              <DownloadIcon width={21} />
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!open || loading || !window.retryTemplates}
            title={
              loading
                ? 'Загружаются шаблоны…'
                : 'Нет шаблонов. Загрузить повторно'
            }
            onClick={() => {
              close();
              window.retryTemplates?.();
            }}
          >
            {loading ? '…' : '↻'}
          </button>
        )}
      </div>
      <span className={styles.status} role="status">
        {notice}
      </span>
      {manual && (
        <textarea
          className={styles.manual}
          aria-label="Скопируйте контекст вручную, нажав Ctrl+C"
          title="Скопируйте контекст вручную, нажав Ctrl+C"
          readOnly
          value={manual}
          ref={field => field?.select()}
          onBlur={() => setManual('')}
        />
      )}
    </div>
  );
};

export default ContextMenu;
