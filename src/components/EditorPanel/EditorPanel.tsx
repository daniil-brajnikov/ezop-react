import React, { FC, ReactNode } from 'react';
import classnames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../redux/types';
import { dictionaryFsa } from '../../redux/modules/dictionary';
import BookIcon from '../../icons/Book.svg';
import FoldIcon from '../../icons/LeftArrowCircle.svg';
import { ExecutionStatus } from '../../types';
import styles from './style.scss';

export interface PanelProps {
  open: boolean;
  onToggle(): void;
  toolbar: ReactNode;
}

interface Props extends PanelProps {
  id: 'text' | 'query';
  label: string;
  status: ExecutionStatus;
  statusText?: string;
  titleContent: ReactNode;
}

const EditorPanel: FC<Props> = ({
  id,
  label,
  status,
  statusText,
  titleContent,
  toolbar,
  open,
  onToggle,
  children
}) => {
  const dispatch = useDispatch();
  const dictionaryOpen = useSelector(
    (state: RootState) => state.dictionary.isOpen
  );
  const hint = (open ? 'Свернуть ' : 'Развернуть ') + label;
  return (
    <section
      className={classnames(styles.panel, styles[id])}
      aria-label={label}
    >
      <div className={classnames(styles.header, styles[status])}>
        {id === 'text' && !open && !dictionaryOpen && (
          <button
            type="button"
            className={styles.book}
            title="Открыть словарь шаблонов"
            aria-label="Открыть словарь шаблонов"
            onClick={() => dispatch(dictionaryFsa.toggleDictionary())}
          >
            <BookIcon width={24} />
          </button>
        )}
        {titleContent}
        <span className={styles.status}>{statusText}</span>
        <button
          type="button"
          className={styles.toggle}
          title={hint}
          aria-label={hint}
          aria-expanded={open}
          aria-controls={id + '-body'}
          onClick={onToggle}
        >
          <FoldIcon width={20} />
        </button>
      </div>
      <div
        id={id + '-body'}
        className={styles.clip}
        aria-hidden={!open}
        ref={node => {
          if (node) node.toggleAttribute('inert', !open);
        }}
      >
        <div className={styles.content}>
          <div className={styles.rail} data-toolbar={id}>
            {toolbar}
          </div>
          <div className={styles.editor}>{children}</div>
        </div>
      </div>
    </section>
  );
};

export default EditorPanel;
