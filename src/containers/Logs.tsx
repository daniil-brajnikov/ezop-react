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

export const selectLogs = (state: RootState) => {
  const { ontology, query } = state;
  const ontologyIsLatest =
    ontology.status !== 'idle' || query.status === 'idle';
  const value = ontologyIsLatest ? ontology.logs : query.logs;
  return compactLogs(value || '');
};

const Logs: FC<Props & { value: string; diagnostic: string }> = ({
  className,
  value,
  diagnostic
}) => {
  const [notice, setNotice] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(diagnostic);
      setNotice('Диагностика скопирована.');
    } catch {
      setNotice('Не удалось скопировать. Разрешите доступ к буферу обмена.');
    }
  };
  return (
    <SideBox
      name="Логи"
      value={notice ? `${value}\n\n${notice}` : value}
      className={className}
      actionLabel="Скопировать для диагностики"
      onAction={copy}
    />
  );
};

const mapState = (state: RootState, ownProps: Props) => {
  const logs = selectLogs(state) || 'Нет сообщений';
  const { ontology, query } = state;
  const diagnostic = [
    'Диагностика редактора ЭЗОП',
    `Онтология: ${ontology.name}`,
    '',
    'Текст онтологии:',
    ontology.value,
    '',
    'Текст запроса:',
    query.value,
    '',
    'Логи:',
    logs
  ].join('\n');
  return { value: logs, diagnostic, className: ownProps.className };
};

export default connect(mapState)(Logs);
