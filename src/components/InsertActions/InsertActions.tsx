import React, { FC } from 'react';
import { useDispatch, useStore } from 'react-redux';
import { AppDispatch, RootState } from '../../redux/types';
import { queryFsa } from '../../redux/modules/query';
import styles from './style.scss';

interface Props {
  text?: string;
  textDisabled?: boolean;
  onInsert(): void;
}

const InsertActions: FC<Props> = ({ text, textDisabled, onInsert }) => {
  const store = useStore<RootState>();
  const dispatch = useDispatch<AppDispatch>();
  const editable = window.serverData.ontology.isDraft;
  const append = () => {
    if (!text) return;
    const { value } = store.getState().query;
    dispatch(queryFsa.setValue(value ? value + '\n' + text : text));
  };

  return (
    <div className={styles.actions}>
      <button
        type="button"
        title={
          editable ? 'Вставить у курсора' : 'Текст доступен только для чтения'
        }
        disabled={!text || !editable || textDisabled}
        onClick={onInsert}
      >
        Вставить в текст
      </button>
      <button type="button" disabled={!text} onClick={append}>
        Вставить в запрос
      </button>
    </div>
  );
};

export default InsertActions;
