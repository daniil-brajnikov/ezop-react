import React, { FC, ChangeEvent } from 'react';
import EditorPanel, { PanelProps } from '../EditorPanel/EditorPanel';
import EditIcon from '../../icons/Pencil.svg';

import styles from './style.scss';
import Editor, { EditorProps } from '../Editor/Editor';
import { ExecutionStatus } from '../../types';

interface Props extends EditorProps, PanelProps {
  name: string;
  status: ExecutionStatus;
  canEditName: boolean;
  statusText?: string;
  onNameEdit(name: string): void;
}

const InputBox: FC<Props> = ({
  open,
  onToggle,
  toolbar,
  name,
  status,
  statusText,
  onChange,
  fontSize,
  value,
  error,
  isReadOnly,
  canEditName,
  editorRef,
  onNameEdit
}) => {
  const handleNameEdit = (e: ChangeEvent<HTMLInputElement>) => {
    onNameEdit(e.target.value);
  };
  return (
    <EditorPanel
      id="text"
      label="текст онтологии"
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
      <Editor
        editorRef={editorRef}
        onChange={onChange}
        fontSize={fontSize}
        value={value}
        error={error}
        isReadOnly={isReadOnly}
      />
    </EditorPanel>
  );
};

export default InputBox;
