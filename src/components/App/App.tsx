import React, { FC, useLayoutEffect, useRef, useState } from 'react';
import classnames from 'classnames';
import { Ace } from 'ace-builds';
import QueryBox from '../../containers/QueryBox';
import styles from './style.scss';
import PageHeader from '../../containers/PageHeader';
import OntologyBox from '../../containers/OntologyBox';
import Logs from '../../containers/Logs';
import Help from '../ContextMenu/Help';
import QueryToolbar from '../../containers/QueryToolbar';
import OntologyToolbar from '../../containers/OntologyToolbar';
import Dictionary from '../../containers/Dictionary';
import ContextMenu from '../ContextMenu/ContextMenu';
import OperationGuard from '../OperationGuard/OperationGuard';

const App: FC = () => {
  const editable = window.serverData.ontology.isDraft;
  const [textOpen, setTextOpen] = useState(editable);
  const [queryOpen, setQueryOpen] = useState(!editable);
  const editor = useRef<Ace.Editor | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const layout = layoutRef.current;
    if (!layout) return;

    const updateDictionaryHeight = () => {
      const top = Math.max(0, layout.getBoundingClientRect().top);
      layout.style.setProperty('--dictionary-offset', `${top}px`);
    };

    const tools = layout.querySelectorAll<HTMLElement>('[data-toolbar] > *');
    const measure = () => {
      // Высота групп кнопок не зависит от выделенного окну места.
      tools.forEach(toolbar => {
        const panel = toolbar.parentElement?.dataset.toolbar;
        const height = Math.ceil(toolbar.getBoundingClientRect().height);
        layout.style.setProperty('--' + panel + '-tools', height + 'px');
      });
      const offset = layout.getBoundingClientRect().top + window.scrollY;
      layout.style.setProperty('--layout-offset', Math.ceil(offset) + 'px');
      updateDictionaryHeight();
    };
    measure();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    tools.forEach(toolbar => observer?.observe(toolbar));
    if (layout.previousElementSibling)
      observer?.observe(layout.previousElementSibling);
    window.addEventListener('scroll', updateDictionaryHeight, {
      passive: true
    });
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', updateDictionaryHeight);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div
      className={classnames(styles.main, {
        [styles.actionsRaised]: !queryOpen
      })}
    >
      <OperationGuard />
      <PageHeader />
      <div
        className={classnames(styles.layout, {
          [styles.textClosed]: !textOpen,
          [styles.queryClosed]: !queryOpen
        })}
        ref={layoutRef}
      >
        <Dictionary className={styles.dictionary} editor={editor} />
        <div className={styles.blockLayout}>
          <OntologyBox
            editorRef={editor}
            open={textOpen}
            onToggle={() => setTextOpen(!textOpen)}
            toolbar={<OntologyToolbar />}
          />
          <QueryBox
            open={queryOpen}
            onToggle={() => setQueryOpen(!queryOpen)}
            toolbar={<QueryToolbar />}
          />
        </div>
      </div>
      <ContextMenu editor={editor} />
      <Help />
      <Logs />
    </div>
  );
};

export default App;
