import React, { FC, useState } from 'react';
import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import SideBox from '../components/SideBox/SideBox';

interface Props {
  className?: string;
}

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

const Logs: FC<Props & { value: string; diagnostic: string }> = ({
  className,
  value,
  diagnostic
}) => {
  const [notice, setNotice] = useState('');
  React.useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 1800);
    return () => clearTimeout(timer);
  }, [notice]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(diagnostic);
      setNotice('Скопировано');
    } catch {
      window.prompt('Скопируйте запрос вручную (Ctrl+C)', diagnostic);
    }
  };
  return (
    <SideBox
      name="Логи"
      value={value}
      className={className}
      actionLabel={diagnostic ? notice || 'Для ИИ' : undefined}
      actionTitle="Скопировать запрос на исправление для ИИ"
      onAction={copy}
    />
  );
};

const mapState = (state: RootState, ownProps: Props) => {
  const logs = selectLogs(state) || 'Нет сообщений';
  const result = latestResult(state);
  return {
    value: logs,
    diagnostic: result.status === 'error' ? result.diagnostic || '' : '',
    className: ownProps.className
  };
};

export default connect(mapState)(Logs);
