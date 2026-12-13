import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';
import { DictionaryEntry } from '../../global';

export const fsa = {
  openDictionary: createAction('DICTIONARY/OPEN')<undefined>(),
  closeDictionary: createAction('DICTIONARY/CLOSE')<undefined>(),
  toggleDictionary: createAction('DICTIONARY/TOGGLE')<undefined>(),
  selectItem: createAction('DICTIONARY/SELECT_ITEM')<
    DictionaryEntry | undefined
  >(),
  setTemplates: createAction('DICTIONARY/SET_TEMPLATES')<DictionaryEntry[]>(),
  setTemplatesError: createAction('DICTIONARY/TEMPLATES_ERROR')<undefined>(),
  setTemplatesLoading: createAction('DICTIONARY/TEMPLATES_LOADING')<undefined>()
};
export const dictionaryFsa = fsa;

interface State {
  isOpen: boolean;
  selection?: DictionaryEntry;
  description: string;
  items: DictionaryEntry[];
  templatesStatus: 'loading' | 'ready' | 'error';
}

const initialState: State = {
  isOpen: false,
  items: [],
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
  .add(fsa.selectItem, (state, { payload }) => ({
    ...state,
    selection: payload
  }))
  .add(fsa.setTemplates, (state, { payload }) => ({
    ...state,
    items: payload,
    templatesStatus: 'ready'
  }))
  .add(fsa.setTemplatesLoading, state => ({
    ...state,
    items: [],
    selection: undefined,
    templatesStatus: 'loading'
  }))
  .add(fsa.setTemplatesError, state => ({
    ...state,
    templatesStatus: 'error'
  }));
