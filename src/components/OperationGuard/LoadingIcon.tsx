import React, { FC } from 'react';
import styles from './style.scss';

const LoadingIcon: FC<{ color: string; compact?: boolean }> = ({
  color,
  compact
}) => (
  <svg
    width={compact ? 24 : 43}
    height={compact ? 24 : 36}
    viewBox={compact ? '0 0 24 24' : '0 0 43 36'}
    aria-label="Загрузка"
  >
    {!compact && <rect width="100%" height="100%" rx="4" fill={color} />}
    <circle
      className={styles.spinner}
      cx="50%"
      cy="50%"
      r="9"
      fill="none"
      stroke={compact ? color : 'white'}
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="43 14"
    />
  </svg>
);

export default LoadingIcon;
