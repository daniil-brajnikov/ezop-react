import { createAction } from 'typesafe-actions';
import { withState } from '../helpers/typesafe-reducer';

export type Operation = 'build' | 'publish' | 'save' | 'query' | null;

export const operationFsa = {
  set: createAction('OPERATION/SET')<Operation>()
};

export const operationReducer = withState<Operation>(null).add(
  operationFsa.set,
  (_state, { payload }) => payload
);

// Two frames allow React to commit the result and the browser to paint it.
export const afterResultPaint = () =>
  new Promise<void>(resolve => {
    if (document.hidden) {
      resolve();
      return;
    }
    const onVisibility = () => {
      if (document.hidden) {
        document.removeEventListener('visibilitychange', onVisibility);
        resolve();
      }
    };
    const finish = () => {
      document.removeEventListener('visibilitychange', onVisibility);
      resolve();
    };
    document.addEventListener('visibilitychange', onVisibility);
    requestAnimationFrame(() => requestAnimationFrame(finish));
  });
