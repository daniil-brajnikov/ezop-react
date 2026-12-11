import React, { FC, ChangeEvent } from 'react';
import classnames from 'classnames';
import EditIcon from '../../icons/Pencil.svg';

import styles from './style.scss';
import AutocompleteEditor, {
  EditorProps
} from '../AutocompleteEditor/AutocompleteEditor';
import QueryResult from '../QueryResult/QueryResult';
import { ExecutionStatus } from '../../types';

interface Props extends EditorProps {
  name: string;
  status: ExecutionStatus;
  canEditName?: boolean;
  statusText?: string;
  answer?: string;
  onNameEdit?(name: string): void;
}

const InputAutocompleteBox: FC<Props> = ({
  name,
  status,
  statusText,
  answer,
  onChange,
  fontSize,
  value,
  error,
  isReadOnly,
  canEditName,
  onNameEdit
}) => {
  const handleNameEdit = (e: ChangeEvent<HTMLInputElement>) => {
    if (onNameEdit) onNameEdit(e.target.value);
  };
  return (
    <div className={styles.main}>
      <div className={classnames(styles.header, styles[status])}>
        {canEditName ? (
          <>
            <EditIcon width={18} height={18} className={styles.editIcon} />
            <input
              onChange={handleNameEdit}
              type="text"
              value={name}
              className={styles.nameEdit}
            />
          </>
        ) : (
          <span className={styles.name}>{name}</span>
        )}
        <div className={styles.rightBlock}>
          {statusText !== undefined && <span>{statusText}</span>}
        </div>
      </div>
      <div className={styles.editorArea}>
        {isReadOnly ? (
          <QueryResult value={answer} fontSize={fontSize} />
        ) : (
          <AutocompleteEditor
            onChange={onChange}
            fontSize={fontSize}
            value={value}
            error={error}
          />
        )}
      </div>
    </div>
  );
};

export default InputAutocompleteBox;
