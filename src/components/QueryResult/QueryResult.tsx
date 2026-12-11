import React, { FC } from 'react';

import styles from './style.scss';

interface Props {
  value?: string;
  fontSize?: number;
}

interface ConversationEntry {
  question: string;
  answer: string;
}

const ANSWER_MARKER = 'ответ : ';

function decodeEntities(text: string) {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
}

function cleanQuestion(text: string) {
  const cleaned = text.replace(/\t/g, ' ').trim();
  const parts = cleaned.split('Новая команда или вопрос:');
  return parts[parts.length - 1].trim();
}

function parseConversation(value: string): ConversationEntry[] {
  const text = value.replace(/\r\n/g, '\n');
  const entries: ConversationEntry[] = [];
  let cursor = 0;
  let markerIndex = text.indexOf(ANSWER_MARKER, cursor);

  while (markerIndex !== -1) {
    const questionRaw = text.slice(cursor, markerIndex);
    const answerStart = markerIndex + ANSWER_MARKER.length;
    const nextMarkerIndex = text.indexOf(ANSWER_MARKER, answerStart);
    const regionEnd = nextMarkerIndex === -1 ? text.length : nextMarkerIndex;
    const region = text.slice(answerStart, regionEnd);

    const regionStart = region.search(/\S/);
    const leading = regionStart === -1 ? region.length : regionStart;
    let answerStartInRegion = leading;
    if (region.startsWith('&quot;', leading)) {
      answerStartInRegion = leading + 6;
    } else if (region.startsWith('"', leading)) {
      answerStartInRegion = leading + 1;
    }

    let closeIndex = region.lastIndexOf('&quot;');
    let closeLength = 6;
    if (closeIndex === -1) {
      closeIndex = region.lastIndexOf('"');
      closeLength = 1;
    }

    const answerRaw =
      closeIndex === -1
        ? region.slice(answerStartInRegion)
        : region.slice(answerStartInRegion, closeIndex);

    entries.push({
      question: cleanQuestion(decodeEntities(questionRaw)),
      answer: answerRaw.trim()
    });

    cursor =
      closeIndex === -1 ? regionEnd : answerStart + closeIndex + closeLength;
    markerIndex = nextMarkerIndex;
  }

  return entries;
}

function renderTable(table: HTMLTableElement) {
  return (
    <table className={styles.table}>
      <tbody>
        {Array.from(table.rows).map((row, rowIndex) => (
          <tr key={rowIndex}>
            {Array.from(row.cells).map((cell, cellIndex) => {
              const content = (cell.textContent || '').trim();
              const isHeader =
                cell.tagName === 'TH' || !!cell.querySelector('b');
              return isHeader ? (
                <th key={cellIndex}>{content}</th>
              ) : (
                <td key={cellIndex}>{content}</td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const AnswerContent: FC<{ answer: string }> = ({ answer }) => {
  if (answer.includes('<table')) {
    const doc = new DOMParser().parseFromString(answer, 'text/html');
    const table = doc.querySelector('table');
    if (table) return renderTable(table);
  }

  if (answer.includes('<html>')) {
    const doc = new DOMParser().parseFromString(answer, 'text/html');
    return (
      <div className={styles.answerText}>
        {(doc.body.textContent || '').trim()}
      </div>
    );
  }

  return <div className={styles.answerText}>{decodeEntities(answer)}</div>;
};

const QueryResult: FC<Props> = ({ value = '', fontSize = 16 }) => {
  const entries = parseConversation(value);

  return (
    <div className={styles.main} style={{ fontSize: fontSize + 'px' }}>
      {entries.length > 0 ? (
        entries.map((entry, index) => (
          <div className={styles.entry} key={index}>
            <p className={styles.question}>{entry.question}</p>
            <p className={styles.answerLabel}>Ответ:</p>
            <AnswerContent answer={entry.answer} />
          </div>
        ))
      ) : (
        <div className={styles.answerText}>{decodeEntities(value)}</div>
      )}
    </div>
  );
};

export default QueryResult;
