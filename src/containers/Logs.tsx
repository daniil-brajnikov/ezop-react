import React, { FC, useState } from 'react';
import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import SideBox from '../components/SideBox/SideBox';
import usePopup from '../components/usePopup';
import styles from '../components/ContextMenu/style.scss';

const compactLogs = (value: string) => {
  const lines = value
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  const compacted: string[] = [];

  lines.forEach(line => {
    if (compacted[compacted.length - 1] !== line) {
      compacted.push(line);
    }
  });

  return compacted.join('\n');
};

const latestResult = (state: RootState) => {
  const { ontology, query } = state;
  const ontologyIsLatest =
    ontology.status !== 'idle' || query.status === 'idle';
  return ontologyIsLatest ? ontology : query;
};

export const selectLogs = (state: RootState) => {
  return compactLogs(latestResult(state).logs || '');
};

const Logs: FC<{ value: string; diagnostic: string }> = ({
  value,
  diagnostic
}) => {
  const { root, trigger, open, setOpen, close } = usePopup();
  const [notice, setNotice] = useState('');
  React.useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 1800);
    return () => clearTimeout(timer);
  }, [notice]);

  const copy = async () => {
    if (!value) return;
    const content = diagnostic || value;
    try {
      await navigator.clipboard.writeText(content);
      setNotice('Скопировано');
    } catch {
      window.prompt('Скопируйте текст вручную (Ctrl+C)', content);
    }
  };

  return (
    <div ref={root} className={styles.logs}>
      <button
        type="button"
        ref={trigger}
        className={styles.trigger}
        title="Логи"
        aria-label="Логи"
        aria-expanded={open}
        aria-controls="logs-panel"
        onClick={() => setOpen(!open)}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      </button>
      <div
        id="logs-panel"
        role="region"
        aria-label="Логи"
        className={styles.logsPanel}
        aria-hidden={!open}
        ref={node => {
          if (node) node.toggleAttribute('inert', !open);
        }}
      >
        <SideBox
          name="Логи"
          value={value || 'Нет сообщений'}
          actionLabel={
            value && notice ? notice : diagnostic ? 'Для ИИ' : 'Копировать'
          }
          actionTitle={
            diagnostic
              ? 'Скопировать запрос на исправление для ИИ'
              : 'Скопировать логи'
          }
          actionDisabled={!value}
          onAction={copy}
          onCollapseClick={close}
        />
      </div>
    </div>
  );
};

const mapState = (state: RootState) => {
  const result = latestResult(state);
  return {
    value: selectLogs(state),
    diagnostic: result.status === 'error' ? result.diagnostic || '' : ''
  };
};

export default connect(mapState)(Logs);
