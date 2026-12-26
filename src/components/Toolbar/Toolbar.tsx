import React, { FC, ReactNodeArray, ReactNode } from 'react';

import styles from './style.scss';
import { ExecutionStatus } from '../../types';

export interface ToolbarProps {
  status: ExecutionStatus;
  buttons: ReactNodeArray;
  mainButton?: ReactNode;
}

const Toolbar: FC<ToolbarProps> = ({ buttons, mainButton }) => {
  return (
    <div className={styles.main}>
      <div className={styles.buttons}>{buttons}</div>
      <div className={styles.mainButton}>{mainButton}</div>
    </div>
  );
};

export default Toolbar;
