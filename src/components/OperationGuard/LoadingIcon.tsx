import React, { FC } from 'react';
import styles from './style.scss';

const LoadingIcon: FC<{ color: string }> = ({ color }) => (
  <svg width="43" height="36" viewBox="0 0 43 36" aria-label="Загрузка">
    <rect width="43" height="36" rx="4" fill={color} />
    <circle
      className={styles.spinner}
      cx="21.5"
      cy="18"
      r="9"
      fill="none"
      stroke="white"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="43 14"
    />
  </svg>
);

export default LoadingIcon;
