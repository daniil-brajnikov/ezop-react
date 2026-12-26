import React from 'react';

export class HelpFormatError extends Error {}

export interface HelpSection {
  title: string;
  blocks: React.ReactElement[];
}

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**'))
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`'))
      return <code key={index}>{part.slice(1, -1)}</code>;
    return part;
  });
}

export function parseHelp(markdown: string) {
  const sections: HelpSection[] = [];
  let section: HelpSection | undefined;
  let paragraph: string[] = [];
  let items: string[] = [];
  let ordered = false;

  const flush = () => {
    if (!section) return;
    const { blocks } = section;
    if (paragraph.length) {
      blocks.push(<p key={blocks.length}>{inline(paragraph.join(' '))}</p>);
      paragraph = [];
    }
    if (items.length) {
      const List = ordered ? 'ol' : 'ul';
      blocks.push(
        <List key={blocks.length}>
          {items.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </List>
      );
      items = [];
    }
  };

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      section = { title: heading[1], blocks: [] };
      sections.push(section);
    } else if (!line) {
      flush();
    } else {
      if (!section)
        throw new HelpFormatError(
          'Начните help.md с заголовка «## Название раздела».'
        );
      const item = /^(-|\d+\.)\s+(.+)$/.exec(line);
      if (item) {
        const numbered = item[1] !== '-';
        if (paragraph.length || numbered !== ordered) flush();
        ordered = numbered;
        items.push(item[2]);
      } else {
        if (items.length) flush();
        paragraph.push(line);
      }
    }
  }
  flush();
  if (!sections.length)
    throw new HelpFormatError(
      'В help.md нет разделов. Добавьте заголовок «## Название раздела».'
    );
  return sections;
}
