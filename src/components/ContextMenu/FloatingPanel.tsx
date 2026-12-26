import React, { FC } from 'react';
import classnames from 'classnames';
import SideBox from '../SideBox/SideBox';
import usePopup from '../usePopup';
import styles from './style.scss';

type Props = React.ComponentProps<typeof SideBox> & {
  id: string;
  icon: React.ReactNode;
  className?: string;
};

const FloatingPanel: FC<Props> = ({
  id,
  icon,
  className,
  children,
  ...box
}) => {
  const { root, trigger, open, setOpen, close } = usePopup();
  return (
    <div ref={root} className={classnames(styles.logs, className)}>
      <button
        type="button"
        ref={trigger}
        className={styles.trigger}
        title={box.name}
        aria-label={box.name}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {icon}
      </button>
      <div
        id={id}
        role="region"
        aria-label={box.name}
        className={styles.logsPanel}
        aria-hidden={!open}
        ref={node => {
          if (node) node.toggleAttribute('inert', !open);
        }}
      >
        <SideBox
          {...box}
          value={children ? open && children : box.value}
          onCollapseClick={close}
        />
      </div>
    </div>
  );
};

export default FloatingPanel;
