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

const mapState = (state: RootState, ownProps: Props) => {
  return {
    name: 'Логи',
    value: selectLogs(state) || 'Нет сообщений',
    className: ownProps.className
  };
};

export default connect(mapState)(SideBox);
