import React, {
  FC,
  ChangeEvent,
  useLayoutEffect,
  useRef,
  useState
} from 'react';
import classnames from 'classnames';
import styles from './style.scss';
import CollapseIcon from '../../icons/LeftArrowCircle.svg';
import Header from '../Header/Header';
import { Ace } from 'ace-builds';
import { DictionaryEntry, DictionarySource } from '../../global';

// The DOM library in TypeScript 3.7 predates ResizeObserver.
declare const ResizeObserver: {
  new (callback: () => void): {
    observe(target: Element): void;
    disconnect(): void;
  };
};

const sources: { id: DictionarySource; label: string }[] = [
  { id: 'kernel', label: 'Ядро' },
  { id: 'current', label: 'Текущая онтология' },
  { id: 'environment', label: 'Среда' },
  { id: 'other', label: 'Другие онтологии' }
];

interface Props {
  editor: React.RefObject<Ace.Editor>;
  items: DictionaryEntry[];
  templatesStatus: 'loading' | 'ready' | 'error';
  isOpen: boolean;
  value: string;
  className?: string;
  selection?: DictionaryEntry;
  description: string;
  onCollapseClick?(): void;
  onItemClick(item?: DictionaryEntry): void;
  onApplyButtonClick(value: string): void;
}

const Dictionary: FC<Props> = ({
  editor,
  items,
  templatesStatus,
  isOpen,
  value,
  selection,
  description,
  className,
  onItemClick,
  onCollapseClick,
  onApplyButtonClick
}) => {
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [hiddenSources, setHiddenSources] = useState<DictionarySource[]>([]);
  const sourceFilterRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const sourceButtonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLSelectElement>(null);
  const pressedSelection = useRef<{ value: string; scrollTop: number }>();
  const scrollAfterDeselect = useRef<number>();
  const previousDescription = useRef('');

  useLayoutEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useLayoutEffect(() => {
    if (!sourcesOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!sourceFilterRef.current?.contains(event.target as Node))
        setSourcesOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () =>
      document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [sourcesOpen]);

  useLayoutEffect(() => {
    if (!selection) return;
    const text = `${selection.name}\n${selection.description}`.toLowerCase();
    setSearch(previous =>
      text.includes(previous.trim().toLowerCase()) ? previous : ''
    );
    const source = selection.source;
    if (source)
      setHiddenSources(previous =>
        previous.includes(source)
          ? previous.filter(hidden => hidden !== source)
          : previous
      );
  }, [selection]);

  const query = search.trim().toLowerCase();
  const sourceCounts = { kernel: 0, current: 0, environment: 0, other: 0 };
  items.forEach(item => {
    if (item.source) sourceCounts[item.source] += 1;
  });
  const filteredItems = items
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        (!item.source || !hiddenSources.includes(item.source)) &&
        `${item.name}\n${item.description}`.toLowerCase().includes(query)
    );
  const selectedIndex = selection ? items.indexOf(selection) : -1;
  const selectionVisible = filteredItems.some(
    ({ index }) => index === selectedIndex
  );
  useLayoutEffect(() => {
    if (selectionVisible) previousDescription.current = description;
  }, [selectionVisible, description]);
  const renderItem = ({
    item,
    index
  }: {
    item: DictionaryEntry;
    index: number;
  }) => (
    <option value={index} key={index} title={item.description}>
      {item.sourceName ? `${item.name} · ${item.sourceName}` : item.name}
    </option>
  );
  useLayoutEffect(() => {
    const list = listRef.current;
    const scrollTop = scrollAfterDeselect.current;
    scrollAfterDeselect.current = undefined;
    if (!isOpen || !list) return;

    const option = list.selectedOptions[0];
    if (scrollTop === undefined && option?.value !== String(selectedIndex))
      return;

    const adjustScroll = () => {
      if (scrollTop !== undefined) {
        list.scrollTop = scrollTop;
        return;
      }
      if (!option) return;
      const row = option.getBoundingClientRect();
      const viewport = list.getBoundingClientRect();
      if (row.top < viewport.top) {
        list.scrollTop += row.top - viewport.top;
      } else if (row.bottom > viewport.bottom) {
        list.scrollTop += row.bottom - viewport.bottom;
      }
    };

    adjustScroll();
    if (typeof ResizeObserver === 'undefined') return;
    // The native list can move its viewport as the description panel animates.
    const observer = new ResizeObserver(adjustScroll);
    observer.observe(list);
    const timeout = window.setTimeout(() => observer.disconnect(), 250);
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
    };
  }, [isOpen, search, hiddenSources, selectedIndex, templatesStatus]);

  const handleValueChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (event.target.value !== '')
      onItemClick(items[Number(event.target.value)]);
  };
  const canEditText = window.serverData.ontology.isDraft;
  const insertInText = () => {
    const ace = editor.current;
    if (
      !selectionVisible ||
      !selection ||
      !canEditText ||
      !ace ||
      ace.getReadOnly()
    )
      return;
    const position = ace.getCursorPosition();
    ace.clearSelection();
    const end = ace
      .getSession()
      .getDocument()
      .insert(position, selection.name);
    ace.moveCursorToPosition(end);
    ace.focus();
  };
  const handleApplyClick = () => {
    if (!selectionVisible || !selection) return;
    onApplyButtonClick(
      value === '' ? selection.name : value + '\n' + selection.name
    );
  };

  return items ? (
    <div
      className={classnames(styles.main, className, {
        [styles.closed]: !isOpen
      })}
      aria-hidden={!isOpen}
    >
      <Header
        name="Словарь"
        icon={<CollapseIcon width={20} />}
        onIconClick={onCollapseClick}
      />
      {templatesStatus === 'loading' && (
        <div role="status">загружаются пояснения к шаблонам</div>
      )}
      {templatesStatus === 'error' && (
        <div role="alert">
          Не удалось загрузить шаблоны.{' '}
          <button type="button" onClick={window.retryTemplates}>
            Повторить
          </button>
        </div>
      )}
      {templatesStatus === 'ready' && (
        <>
          <div className={styles.toolbar}>
            <div
              className={styles.sourceFilter}
              ref={sourceFilterRef}
              onBlur={event => {
                if (
                  event.relatedTarget &&
                  !event.currentTarget.contains(event.relatedTarget as Node)
                )
                  setSourcesOpen(false);
              }}
              onKeyDown={event => {
                if (event.key === 'Escape' && sourcesOpen) {
                  setSourcesOpen(false);
                  sourceButtonRef.current?.focus();
                }
              }}
            >
              <button
                type="button"
                ref={sourceButtonRef}
                aria-expanded={sourcesOpen}
                aria-controls="dictionary-sources"
                onClick={() => setSourcesOpen(!sourcesOpen)}
              >
                Источники ▾
              </button>
              <div
                id="dictionary-sources"
                className={styles.sourceOptions}
                hidden={!sourcesOpen}
              >
                {sources.map(({ id, label }) => (
                  <label key={id}>
                    <input
                      type="checkbox"
                      checked={!hiddenSources.includes(id)}
                      onChange={() =>
                        setHiddenSources(previous =>
                          previous.includes(id)
                            ? previous.filter(source => source !== id)
                            : [...previous, id]
                        )
                      }
                    />
                    {label} <span>{sourceCounts[id]}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              type="button"
              aria-label="Поиск по словарю"
              title="Поиск по словарю"
              aria-expanded={searchOpen}
              aria-controls="dictionary-search"
              onClick={() => {
                setSearchOpen(!searchOpen);
                if (searchOpen) setSearch('');
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <circle
                  cx="7"
                  cy="7"
                  r="4.25"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="m10 10 3.5 3.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </button>
          </div>
          {searchOpen && (
            <input
              id="dictionary-search"
              className={styles.search}
              ref={searchRef}
              type="search"
              aria-label="Поиск по шаблонам и пояснениям"
              placeholder="Поиск по шаблонам и пояснениям"
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          )}
          {filteredItems.length === 0 && <div>Шаблоны не найдены</div>}
          <select
            ref={listRef}
            size={8}
            aria-label="Шаблоны словаря"
            value={selectionVisible ? String(selectedIndex) : ''}
            className={styles.items}
            onChange={handleValueChange}
            onMouseDown={event => {
              const list = event.currentTarget;
              const row = list.selectedOptions[0]?.getBoundingClientRect();
              const viewport = list.getBoundingClientRect();
              pressedSelection.current =
                event.button === 0 &&
                selectionVisible &&
                row &&
                event.clientY >= Math.max(row.top, viewport.top) &&
                event.clientY < Math.min(row.bottom, viewport.bottom) &&
                event.clientX >= viewport.left &&
                event.clientX < viewport.left + list.clientWidth
                  ? { value: list.value, scrollTop: list.scrollTop }
                  : undefined;
            }}
            onClick={event => {
              const pressed = pressedSelection.current;
              pressedSelection.current = undefined;
              if (
                event.detail &&
                pressed &&
                pressed.value === event.currentTarget.value
              ) {
                scrollAfterDeselect.current = pressed.scrollTop;
                onItemClick();
              }
            }}
          >
            <option value="" hidden />
            {sources.map(({ id, label }) => {
              const entries = filteredItems.filter(
                ({ item }) => item.source === id
              );
              return (
                entries.length > 0 && (
                  <optgroup key={id} label={label}>
                    {entries.map(renderItem)}
                  </optgroup>
                )
              );
            })}
            {filteredItems.filter(({ item }) => !item.source).map(renderItem)}
          </select>
        </>
      )}
      <div className={styles.details} aria-hidden={!selectionVisible}>
        <div className={styles.detailsClip}>
          <div className={styles.detailsContent}>
            <Header name="Описание шаблона" />
            <div className={styles.description}>
              {selectionVisible ? description : previousDescription.current}
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                title={
                  canEditText
                    ? 'Вставить шаблон у курсора'
                    : 'Текст доступен только для чтения'
                }
                disabled={!selectionVisible || !canEditText}
                onClick={insertInText}
              >
                Вставить в текст
              </button>
              <button
                type="button"
                disabled={!selectionVisible}
                onClick={handleApplyClick}
              >
                Вставить в запрос
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  ) : null;
};

export default Dictionary;
