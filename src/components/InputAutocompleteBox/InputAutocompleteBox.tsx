import React, { FC, ChangeEvent } from 'react';
import EditorPanel, { PanelProps } from '../EditorPanel/EditorPanel';
import EditIcon from '../../icons/Pencil.svg';

import styles from './style.scss';
import AutocompleteEditor, {
  EditorProps
} from '../AutocompleteEditor/AutocompleteEditor';
import QueryResult from '../QueryResult/QueryResult';
import { ExecutionStatus } from '../../types';

interface Props extends EditorProps, PanelProps {
  name: string;
  status: ExecutionStatus;
  canEditName?: boolean;
  statusText?: string;
  answer?: string;
  onNameEdit?(name: string): void;
}

const InputAutocompleteBox: FC<Props> = ({
  open,
  onToggle,
  toolbar,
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
    <EditorPanel
      id="query"
      label="запрос"
      open={open}
      onToggle={onToggle}
      toolbar={toolbar}
      status={status}
      statusText={statusText}
      titleContent={
        canEditName ? (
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
          <span>{name}</span>
        )
      }
    >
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
    </EditorPanel>
  );
};

export default InputAutocompleteBox;
