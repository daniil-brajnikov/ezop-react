import React, { useEffect, useRef, useState } from 'react';
import FloatingPanel from './FloatingPanel';
import { HelpFormatError, HelpSection, parseHelp } from './parseHelp';
import styles from './style.scss';

const Guide = () => {
  const [sections, setSections] = useState<HelpSection[]>([]);
  const [error, setError] = useState('');
  const article = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const response = await fetch('help.md', { cache: 'no-store', signal });
        if (!response.ok) throw new Error();
        const text = await response.text();
        if (!signal.aborted) setSections(parseHelp(text));
      } catch (reason) {
        if (!signal.aborted) {
          setError(
            reason instanceof HelpFormatError
              ? reason.message
              : 'Не удалось загрузить справку. Закройте окно и откройте его снова.'
          );
        }
      }
    }

    load();
    return () => controller.abort();
  }, []);

  if (error)
    return (
      <p className={styles.helpStatus} role="alert">
        {error}
      </p>
    );
  if (!sections.length)
    return (
      <p className={styles.helpStatus} role="status">
        Загружаем справку…
      </p>
    );

  const jump = (index: number) => {
    const page = article.current;
    if (!page) return;
    const section = page.children[index] as HTMLElement;
    section.focus({ preventScroll: true });
    page.scrollTop = section.offsetTop;
    setCurrent(index);
  };

  return (
    <div className={styles.guide}>
      <nav className={styles.contents} aria-label="Разделы справки">
        <h3>Содержание</h3>
        {sections.map(({ title }, index) => (
          <button
            key={index}
            type="button"
            aria-current={current === index ? 'location' : undefined}
            onClick={() => jump(index)}
          >
            {title}
          </button>
        ))}
      </nav>
      <select
        className={styles.sectionPicker}
        aria-label="Раздел справки"
        value={current}
        onChange={event => jump(Number(event.target.value))}
      >
        {sections.map(({ title }, index) => (
          <option key={index} value={index}>
            {title}
          </option>
        ))}
      </select>
      <article
        className={styles.article}
        ref={article}
        onScroll={event => {
          const page = event.currentTarget;
          const next = Array.from(page.children).findIndex(
            section => (section as HTMLElement).offsetTop > page.scrollTop + 1
          );
          setCurrent(next === -1 ? sections.length - 1 : Math.max(0, next - 1));
        }}
      >
        {sections.map(({ title, blocks }, index) => (
          <section key={index} tabIndex={-1} aria-label={title}>
            <h2>{title}</h2>
            {blocks}
          </section>
        ))}
      </article>
    </div>
  );
};

const Help = () => (
  <FloatingPanel
    id="help-panel"
    name="Справка"
    className={styles.help}
    icon="?"
  >
    <Guide />
  </FloatingPanel>
);

export default Help;
