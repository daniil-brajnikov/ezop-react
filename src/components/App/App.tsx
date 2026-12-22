import React, { FC, useLayoutEffect, useRef } from 'react';
import { Ace } from 'ace-builds';
import QueryBox from '../../containers/QueryBox';
import styles from './style.scss';
import PageHeader from '../../containers/PageHeader';
import OntologyBox from '../../containers/OntologyBox';
import Logs from '../../containers/Logs';
import QueryToolbar from '../../containers/QueryToolbar';
import OntologyToolbar from '../../containers/OntologyToolbar';
import Dictionary from '../../containers/Dictionary';
import ChatWidget from '../ChatWidget/ChatWidget';
import ContextMenu from '../ContextMenu/ContextMenu';
import OperationGuard from '../OperationGuard/OperationGuard';

const App: FC = () => {
  const editor = useRef<Ace.Editor | null>(null);
  const layoutRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const layout = layoutRef.current;
    if (!layout) return;

    const updateDictionaryHeight = () => {
      const top = Math.max(0, layout.getBoundingClientRect().top);
      layout.style.setProperty('--dictionary-offset', `${top}px`);
    };

    updateDictionaryHeight();
    window.addEventListener('scroll', updateDictionaryHeight, {
      passive: true
    });
    window.addEventListener('resize', updateDictionaryHeight);
    return () => {
      window.removeEventListener('scroll', updateDictionaryHeight);
      window.removeEventListener('resize', updateDictionaryHeight);
    };
  }, []);

  return (
    <div className={styles.main}>
      <OperationGuard />
      <PageHeader />
      <ChatWidget editor={editor} />
      <ContextMenu editor={editor} />
      <div className={styles.layout} ref={layoutRef}>
        <Dictionary className={styles.dictionary} editor={editor} />
        <div className={styles.blockLayout}>
          <div className={styles.block}>
            <div className={styles.block}>
              <OntologyToolbar />
              <OntologyBox editorRef={editor} />
            </div>
          </div>
          <div className={styles.block}>
            <QueryToolbar />
            <div className={styles.queryBlock}>
              <QueryBox />
            </div>
            <Logs className={styles.logs} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
