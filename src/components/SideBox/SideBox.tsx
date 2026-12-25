import React, { FC } from 'react';
import classnames from 'classnames';

import styles from './style.scss';
import Header from '../Header/Header';

interface Props {
  name: string;
  value?: string;
  className?: string;
  onCollapseClick?(): void;
  actionTitle?: string;
  actionLabel?: string;
  onAction?(): void;
}

const SideBox: FC<Props> = ({
  name,
  value,
  className,
  onCollapseClick,
  actionTitle,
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
            onClick={onAction}
          >
            {actionLabel}
          </button>
        )}
      </Header>
      <div className={styles.value}>{value}</div>
    </div>
  );
};

export default SideBox;
