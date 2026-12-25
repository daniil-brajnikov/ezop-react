import { rootReducer } from './rootReducer';
import { ExecutionStatus } from '../types';
import { AnyAction } from 'redux';
import { ThunkAction, ThunkDispatch } from 'redux-thunk';

export interface Action<Payload> {
  type: string;
  payload?: Payload;
}

export type RootState = ReturnType<typeof rootReducer>;
export type AppThunk = ThunkAction<
  Promise<void>,
  RootState,
  unknown,
  AnyAction
>;
export type AppDispatch = ThunkDispatch<RootState, unknown, AnyAction>;

export interface Query {
  value: string;
  error: string;
  logs: string;
  diagnostic?: string;
  status: ExecutionStatus;
}
export interface Answer {
  value: string;
}
