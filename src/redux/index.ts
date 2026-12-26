import { createStore, applyMiddleware } from 'redux';
import thunkMiddleware from 'redux-thunk';

import { rootReducer } from './rootReducer';
import { RootState } from './types';

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export default function configureStore(preloadedState?: RootState) {
  const store = createStore(
    rootReducer,
    preloadedState,
    applyMiddleware(thunkMiddleware)
  );

  let listening = false;
  const updateWarning = () => {
    const { value, name, saved } = store.getState().ontology;
    const dirty =
      window.serverData.ontology.isDraft &&
      (value !== saved.value || name !== saved.name);
    if (dirty === listening) return;
    if (dirty) {
      window.addEventListener('beforeunload', warnBeforeUnload);
    } else {
      window.removeEventListener('beforeunload', warnBeforeUnload);
    }
    listening = dirty;
  };
  updateWarning();
  store.subscribe(updateWarning);
  return store;
}
