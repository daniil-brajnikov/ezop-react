import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';

export const fsa = {
  openDictionary: createAction('DICTIONARY/OPEN')<undefined>(),
  closeDictionary: createAction('DICTIONARY/CLOSE')<undefined>(),
  toggleDictionary: createAction('DICTIONARY/TOGGLE')<undefined>(),
  selectItem: createAction('DICTIONARY/SELECT_ITEM')<{
    name: string;
    description: string;
  }>(),
  setTemplates: createAction('DICTIONARY/SET_TEMPLATES')<string[]>(),
  setTemplatesError: createAction('DICTIONARY/TEMPLATES_ERROR')<undefined>(),
  setTemplatesLoading: createAction('DICTIONARY/TEMPLATES_LOADING')<undefined>()
};
export const dictionaryFsa = fsa;

interface State {
  isOpen: boolean;
  selection?: { name: string; description: string };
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
    templatesStatus: 'loading'
  }))
  .add(fsa.setTemplatesError, state => ({
    ...state,
    templatesStatus: 'error'
  }));

export const setItemDescription = (itemName: string) =>
  fsa.selectItem({
    name: itemName,
    description: window.serverData.templateDescriptions?.[itemName] ?? ''
  });
