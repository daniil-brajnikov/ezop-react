import { correction } from '../helpers/correction';
import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';
import { changeFontSize } from '../helpers/misc';
import { Query, RootState, AppThunk } from '../types';
import {
  OntologyBuildError,
  requestBuildOntology,
  requestSaveOntology,
  requestPublishOntology
} from '../helpers/request';
import { ExecutionStatus } from '../../types';
import { operationFsa, afterResultPaint } from './operation';

const fsa = {
  increaseFont: createAction('ONTOLOGY/INCREASE_FONT')<undefined>(),
  decreaseFont: createAction('ONTOLOGY/DECREASE_FONT')<undefined>(),
  setBuilt: createAction('ONTOLOGY/SET_BUILT')<string>(),
  setSaved: createAction('ONTOLOGY/SET_SAVED')<{
    value: string;
    name: string;
  }>(),
  setValue: createAction('ONTOLOGY/SET_VALUE')<string>(),
  setName: createAction('ONTOLOGY/SET_NAME')<string>(),
  setStatus: createAction('ONTOLOGY/SET_STATUS')<ExecutionStatus>(),
  setStatusText: createAction('ONTOLOGY/SET_STATUS_TEXT')<string>(),
  setOntology: createAction('ONTOLOGY/SET_ONTOLOGY')<Omit<Query, 'value'>>()
};
export const ontologyFsa = fsa;

interface State extends Query {
  saved: { value: string; name: string };
  builtId: string;
  fontSize: number;
  statusText: string;
  name: string;
}

const initialDraft = {
  value: window.serverData.ontology.text,
  name: window.serverData.ontology.title
};

const initialState: State = {
  ...initialDraft,
  saved: initialDraft,
  builtId: '',
  fontSize: 16,
  error: '',
  logs: '',
  status: 'idle',
  statusText: window.serverData.ontology.isDraft ? 'Черновик' : ''
};

export const ontologyReducer = withState(initialState)
  .add(fsa.increaseFont, state => ({
    ...state,
    fontSize: changeFontSize(state.fontSize, 2)
  }))
  .add(fsa.decreaseFont, state => ({
    ...state,
    fontSize: changeFontSize(state.fontSize, -2)
  }))
  .add(fsa.setBuilt, (state, { payload }) => ({ ...state, builtId: payload }))
  .add(fsa.setSaved, (state, { payload }) => ({ ...state, saved: payload }))
  .add(fsa.setValue, (state, { payload }) => ({
    ...state,
    builtId: state.value === payload ? state.builtId : '',
    value: payload
  }))
  .add(fsa.setName, (state, { payload }) => ({
    ...state,
    builtId: state.name === payload ? state.builtId : '',
    name: payload
  }))
  .add(fsa.setStatus, (state, { payload }) => ({
    ...state,
    status: payload
  }))
  .add(fsa.setStatusText, (state, { payload }) => ({
    ...state,
    statusText: payload
  }))
  .add(
    fsa.setOntology,
    (state, { payload: { error, logs, status, diagnostic } }) => ({
      ...state,
      error,
      diagnostic,
      logs,
      status
    })
  );

export const buildOntology = (): AppThunk => async (dispatch, getState) => {
  if (getState().operation) return;
  dispatch(operationFsa.set('build'));
  dispatch(fsa.setBuilt(''));
  try {
    const {
      ontology: { value, name }
    }: RootState = getState();

    let statusText;
    let diagnostic: string | undefined;
    let error = '';
    let logs = '';
    let status: ExecutionStatus;
    let saved = false;
    let saveError: Error | undefined;

    try {
      if (window.serverData.ontology.isDraft && value != '' && name != '') {
        await requestSaveOntology(value, name, 'CC');
        dispatch(fsa.setSaved({ value, name }));
        saved = true;
      }
    } catch (err) {
      console.error(err);
      saveError = err;
    }

    if (saveError) {
      error = saveError.name;
      logs = saveError.message;
      diagnostic = correction('Сохранить черновик перед построением', logs);
      status = 'error';
      statusText = 'Ошибка сохранения. Построение не выполнено';
    } else {
      try {
        logs = await requestBuildOntology(value, name);
        const current = getState().ontology;
        if (saved && current.name === name && current.value === value)
          dispatch(fsa.setBuilt(window.serverData.curcnpt_id));
        window.refreshTemplates?.();
        status = 'success';
        statusText = saved
          ? 'Черновик сохранён и построен'
          : 'Онтология построена';
      } catch (err) {
        console.error(err);
        error = err.name;
        logs = err.message;
        diagnostic = correction(
          'Построить онтологию',
          logs,
          value,
          err instanceof OntologyBuildError ? error : ''
        );
        status = 'error';
        statusText = saved
          ? 'Черновик сохранён, ошибка построения'
          : 'Ошибка построения';
      }
    }

    dispatch(
      fsa.setOntology({
        diagnostic,
        error,
        logs,
        status
      })
    );
    dispatch(fsa.setStatusText(statusText));
  } finally {
    await afterResultPaint();
    dispatch(operationFsa.set(null));
  }
};

export const saveOntology = (): AppThunk => async (dispatch, getState) => {
  const {
    ontology: { value, name }
  }: RootState = getState();
  if (getState().operation || !window.serverData.ontology.isDraft) return;
  dispatch(operationFsa.set('save'));
  try {
    dispatch(ontologyFsa.setStatus('idle'));
    dispatch(ontologyFsa.setStatusText('Черновик'));

    let error = '';
    let logs = '';
    let status: ExecutionStatus;
    let statusText;
    try {
      logs = await requestSaveOntology(value, name, 'SaveOntology');
      dispatch(fsa.setSaved({ value, name }));
      status = 'success';
      statusText = 'Черновик сохранен';
    } catch (err) {
      console.error(err);
      error = err.name;
      logs = err.message;
      status = 'error';
      statusText = 'Ошибка сохранения';
    }
    dispatch(ontologyFsa.setStatus(status));
    dispatch(fsa.setStatusText(statusText));
    dispatch(
      fsa.setOntology({
        diagnostic:
          status === 'error'
            ? correction('Сохранить черновик', logs)
            : undefined,
        error,
        logs,
        status
      })
    );
  } finally {
    await afterResultPaint();
    dispatch(operationFsa.set(null));
  }
};

export const publishOntology = (): AppThunk => async (dispatch, getState) => {
  const {
    ontology: { builtId, name, value },
    operation
  } = getState();
  if (
    operation ||
    !window.serverData.ontology.isDraft ||
    !builtId ||
    builtId !== window.serverData.curcnpt_id
  )
    return;
  if (
    !window.confirm(
      'Опубликовать «' +
        name +
        '»? Карточка онтологии заменит черновик. Редактирование завершится.'
    )
  )
    return;
  dispatch(operationFsa.set('publish'));
  try {
    const nid = await requestPublishOntology(value, name);
    window.serverData.ontology.isDraft = false;
    dispatch(fsa.setBuilt(''));
    dispatch(fsa.setStatusText('Онтология опубликована'));
    window.location.replace('/ezop/?q=node/' + nid);
  } catch (err) {
    dispatch(
      fsa.setOntology({
        status: 'error',
        diagnostic: correction('Опубликовать онтологию', err.message),
        error: 'Ошибка публикации',
        logs: err.message
      })
    );
    dispatch(fsa.setStatusText('Ошибка публикации'));
  } finally {
    dispatch(operationFsa.set(null));
  }
};
