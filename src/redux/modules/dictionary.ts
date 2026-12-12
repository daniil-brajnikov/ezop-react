import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';
import { AppThunk } from '../types';
import { requestDictionaryItemDescription } from '../helpers/request';

export const fsa = {
  openDictionary: createAction('DICTIONARY/OPEN')<undefined>(),
  closeDictionary: createAction('DICTIONARY/CLOSE')<undefined>(),
  toggleDictionary: createAction('DICTIONARY/TOGGLE')<undefined>(),
  setDescription: createAction('DICTIONARY/SET_DESCRIPTION')<string>(),
  setTemplates: createAction('DICTIONARY/SET_TEMPLATES')<string[]>(),
  setTemplatesError: createAction('DICTIONARY/TEMPLATES_ERROR')<undefined>()
};
export const dictionaryFsa = fsa;

interface State {
  isOpen: boolean;
  description: string;
  items: string[];
  templatesStatus: 'loading' | 'ready' | 'error';
}

const initialState: State = {
  isOpen: false,
  items: window.serverData.templates,
  templatesStatus: window.templatesPromise ? 'loading' : 'ready',
  description: 'Выберите шаблон из словаря выше, чтобы узнать для чего он'
};

export const dictionaryReducer = withState(initialState)
  .add(fsa.openDictionary, state => ({
    ...state,
    isOpen: true
  }))
  .add(fsa.closeDictionary, state => ({
    ...state,
    isOpen: false
  }))
  .add(fsa.toggleDictionary, state => ({
    ...state,
    isOpen: !state.isOpen
  }))
  .add(fsa.setDescription, (state, { payload }) => ({
    ...state,
    description: payload
  }))
  .add(fsa.setTemplates, (state, { payload }) => ({
    ...state,
    items: payload,
    templatesStatus: 'ready'
  }))
  .add(fsa.setTemplatesError, state => ({
    ...state,
    templatesStatus: 'error'
  }));

export const setItemDescription = (
  itemName: string
): AppThunk => async dispatch => {
  const description = (await requestDictionaryItemDescription(itemName)) ?? '';
  dispatch(fsa.setDescription(description));
};
