import { correction } from '../helpers/correction';
import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';
import { changeFontSize } from '../helpers/misc';
import { RootState, Query, AppThunk } from '../types';
import { QueryRemainderError, requestRunCommand } from '../helpers/request';
import { ExecutionStatus } from '../../types';
import { answersFsa } from './answers';
import { operationFsa, afterResultPaint } from './operation';

const fsa = {
  increaseFont: createAction('QUERY/INCREASE_FONT')<undefined>(),
  decreaseFont: createAction('QUERY/DECREASE_FONT')<undefined>(),
  setValue: createAction('QUERY/SET_VALUE')<string>(),
  setStatus: createAction('QUERY/SET_STATUS')<ExecutionStatus>(),
  setQuery: createAction('QUERY/SET_QUERY')<Query>(),
  clearQuery: createAction('QUERY/CLEAR_QUERY')<undefined>()
};
export const queryFsa = fsa;

interface State extends Query {
  fontSize: number;
}

const initialState: State = {
  fontSize: 16,
  value: '',
  error: '',
  logs: '',
  status: 'idle'
};

export const queryReducer = withState(initialState)
  .add(fsa.increaseFont, state => ({
    ...state,
    fontSize: changeFontSize(state.fontSize, 2)
  }))
  .add(fsa.decreaseFont, state => ({
    ...state,
    fontSize: changeFontSize(state.fontSize, -2)
  }))
  .add(fsa.setValue, (state, { payload }) => ({
    ...state,
    value: payload
  }))
  .add(fsa.setStatus, (state, { payload }) => ({
    ...state,
    status: payload
  }))
  .add(
    fsa.setQuery,
    (state, { payload: { value, error, logs, status, diagnostic } }) => ({
      ...state,
      value: error ? state.value : value,
      error,
      diagnostic,
      logs,
      status
    })
  )
  .add(fsa.clearQuery, state => ({
    ...state,
    value: '',
    error: '',
    diagnostic: undefined,
    logs: '',
    status: 'idle'
  }));

export const runQuery = (): AppThunk => async (dispatch, getState) => {
  if (getState().operation) return;
  dispatch(operationFsa.set('query'));
  try {
    const { query }: RootState = getState();

    const originalQuery = query.value;
    let diagnostic: string | undefined;
    let error = '';
    let logs = '';
    let status: ExecutionStatus;
    let answer = '';
    try {
      [answer, logs] = await requestRunCommand(originalQuery);
      status = 'success';
    } catch (err) {
      console.error(err);
      error = err.name;
      logs = err.message;
      diagnostic = correction(
        'Выполнить запрос',
        logs,
        originalQuery,
        err instanceof QueryRemainderError ? err.remainder : ''
      );
      status = 'error';
    }

    dispatch(
      queryFsa.setQuery({
        value: originalQuery,
        diagnostic,
        error,
        logs,
        status
      })
    );
    dispatch(answersFsa.setValue(answer));
  } finally {
    await afterResultPaint();
    dispatch(operationFsa.set(null));
  }
};
