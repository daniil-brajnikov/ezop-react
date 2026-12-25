import React, { FC } from 'react';
import BuildIcon from '../../icons/Build.svg';
import DictionaryIcon from '../../icons/Book.svg';
import SaveIcon from '../../icons/Save.svg';
import PublishIcon from '../../icons/Upload.svg';
import ZoomInIcon from '../../icons/ZoomIn.svg';
import ZoomOutIcon from '../../icons/ZoomOut.svg';
import Toolbar, { ToolbarProps } from '../Toolbar/Toolbar';
import Button from '../Button/Button';
import LoadingIcon from '../OperationGuard/LoadingIcon';
import ContextMenu from '../ContextMenu/ContextMenu';
import { Ace } from 'ace-builds';

interface Props extends Pick<ToolbarProps, 'status'> {
  isOntologyReadOnly: boolean;
  canPublish: boolean;
  isBuilding: boolean;
  isSaving: boolean;
  editor: React.RefObject<Ace.Editor | null>;
  onDictionaryClick(): void;
  onSaveClick(): void;
  onPublishClick(): void;
  onZoomInClick(): void;
  onZoomOutClick(): void;
  onBuildClick(): void;
}

const OntologyToolbar: FC<Props> = ({
  status,
  isOntologyReadOnly,
  canPublish,
  isBuilding,
  isSaving,
  editor,
  onDictionaryClick,
  onSaveClick,
  onPublishClick,
  onZoomInClick,
  onZoomOutClick,
  onBuildClick
}) => {
  const buttons = [
    <ContextMenu editor={editor} key="context-menu" />,
    <Button
      title="Увеличить шрифт в окне онтологии"
      onClick={onZoomInClick}
      key="zoom-in"
    >
      <ZoomInIcon width={24} />
    </Button>,
    <Button
      title="Уменьшить шрифт в окне онтологии"
      onClick={onZoomOutClick}
      key="zoom-out"
    >
      <ZoomOutIcon width={24} />
    </Button>,
    <Button
      title="Открыть или закрыть словарь шаблонов"
      onClick={onDictionaryClick}
      key="dictionary"
    >
      <DictionaryIcon width={24} />
    </Button>,
    <Button
      title="Сохранить черновик"
      isDisabled={isOntologyReadOnly}
      onClick={onSaveClick}
      key="save"
    >
      {isSaving ? (
        <LoadingIcon color="#7790FF" compact />
      ) : (
        <SaveIcon width={24} />
      )}
    </Button>,
    <Button
      title="Опубликовать онтологию"
      isDisabled={!canPublish}
      onClick={onPublishClick}
      key="publish"
    >
      <PublishIcon width={26} />
    </Button>
  ];

  const mainButton = (
    <Button
      title="Построить онтологию"
      isDisabled={isOntologyReadOnly}
      onClick={onBuildClick}
    >
      {isBuilding ? <LoadingIcon color="#7790FF" /> : <BuildIcon width={43} />}
    </Button>
  );

  return <Toolbar status={status} buttons={buttons} mainButton={mainButton} />;
};

export default OntologyToolbar;
