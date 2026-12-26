import React, { FC } from 'react';
import classnames from 'classnames';

import styles from './style.scss';
import Header from '../Header/Header';

interface Props {
  name: string;
  value?: React.ReactNode;
  className?: string;
  onCollapseClick?(): void;
  actionTitle?: string;
  actionDisabled?: boolean;
  actionLabel?: string;
  onAction?(): void;
}

const SideBox: FC<Props> = ({
  name,
  value,
  className,
  onCollapseClick,
  actionTitle,
  actionDisabled,
  actionLabel,
  onAction
}) => {
  return (
    <div className={classnames(styles.main, className)}>
      <Header name={name} onIconClick={onCollapseClick}>
        {actionLabel && onAction && (
          <button
            className={styles.action}
            title={actionTitle}
            aria-label={actionTitle}
            type="button"
            disabled={actionDisabled}
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
        {onCollapseClick && (
          <button
            type="button"
            className={styles.close}
            onClick={onCollapseClick}
            aria-label={`Закрыть ${name.toLowerCase()}`}
          >
            ×
          </button>
        )}
      </Header>
      {typeof value === 'string' ? (
        <div className={styles.value}>{value}</div>
      ) : (
        value
      )}
    </div>
  );
};

export default SideBox;
