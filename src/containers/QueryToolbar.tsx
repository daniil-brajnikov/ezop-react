import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import QueryToolbar from '../components/QueryToolbar/QueryToolbar';
import { AppDispatch } from '../redux/types';
import { queryFsa, runQuery } from '../redux/modules/query';
import { answersFsa } from '../redux/modules/answers';

const mapState = (state: RootState) => {
  const { status } = state.query;
  const answer = state.answers.value;
  const isAnswerShown =
    status === 'success' && !!answer && answer.includes('ответ : ');

  return {
    status,
    isRunning: state.operation === 'query',
    isEditDisabled: !isAnswerShown
  };
};

const mapDispatch = (dispatch: AppDispatch) => ({
  onRunClick: () => {
    dispatch(runQuery());
  },
  onDeleteClick: () => {
    dispatch(queryFsa.clearQuery());
  },
  onZoomInClick: () => {
    dispatch(queryFsa.increaseFont());
  },
  onZoomOutClick: () => {
    dispatch(queryFsa.decreaseFont());
  },
  onEditClick: () => {
    dispatch(queryFsa.setStatus('idle'));
    dispatch(answersFsa.setValue(''));
  }
});

export default connect(mapState, mapDispatch)(QueryToolbar);
