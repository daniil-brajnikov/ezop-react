import { connect } from 'react-redux';
import { RootState } from '../redux/types';
import InputAutocompleteBox from '../components/InputAutocompleteBox/InputAutocompleteBox';
import { Dispatch } from 'redux';
import { queryFsa } from '../redux/modules/query';
import { answersFsa } from '../redux/modules/answers';

const mapState = (state: RootState) => {
  const {
    query: { fontSize, value, error, status },
    answers: { value: answer }
  } = state;

  let statusText;
  if (status === 'error') {
    statusText = 'Ошибка выполнения запроса';
  } else if (status === 'success') {
    statusText = 'Запрос выполнен успешно';
  }

  const hasAnswer =
    status === 'success' && !!answer && answer.includes('ответ : ');

  return {
    name: 'Запрос',
    status,
    statusText,
    fontSize,
    value,
    answer,
    isReadOnly: hasAnswer,
    error
  };
};

const mapDispatch = (dispatch: Dispatch) => ({
  onChange: (value: string) => {
    dispatch(queryFsa.setValue(value));
    dispatch(queryFsa.setStatus('idle'));
    dispatch(answersFsa.setValue(''));
  }
});

export default connect(mapState, mapDispatch)(InputAutocompleteBox);
