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
import Button from '../Button/Button';
import { DictionaryEntry } from '../../global';

interface Props {
  items: DictionaryEntry[];
  templatesStatus: 'loading' | 'ready' | 'error';
  isOpen: boolean;
  value: string;
  className?: string;
  selection?: DictionaryEntry;
  description: string;
  onCollapseClick?(): void;
  onItemClick(item: DictionaryEntry): void;
  onApplyButtonClick(value: string): void;
}

const Dictionary: FC<Props> = ({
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
  const listRef = useRef<HTMLSelectElement>(null);

  useLayoutEffect(() => {
    if (!selection) return;
    const text = `${selection.name}\n${selection.description}`.toLowerCase();
    setSearch(previous =>
      text.includes(previous.trim().toLowerCase()) ? previous : ''
    );
  }, [selection]);

  const query = search.trim().toLowerCase();
  const filteredItems = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) =>
      `${item.name}\n${item.description}`.toLowerCase().includes(query)
    );
  const selectedIndex = selection ? items.indexOf(selection) : -1;
  useLayoutEffect(() => {
    const list = listRef.current;
    const option = list?.selectedOptions[0];
    if (!isOpen || !list || !option || option.value !== String(selectedIndex))
      return;
    const row = option.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    if (row.top < viewport.top) {
      list.scrollTop += row.top - viewport.top;
    } else if (row.bottom > viewport.bottom) {
      list.scrollTop += row.bottom - viewport.bottom;
    }
  }, [isOpen, search, selectedIndex, templatesStatus]);

  const handleValueChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (event.target.value !== '')
      onItemClick(items[Number(event.target.value)]);
  };
  const handleApplyClick = () => {
    if (!selection) return;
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
          <input
            type="search"
            aria-label="Поиск по шаблонам и пояснениям"
            placeholder="Поиск по шаблонам и пояснениям"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
          {filteredItems.length === 0 && <div>Шаблоны не найдены</div>}
          <select
            ref={listRef}
            size={8}
            aria-label="Шаблоны словаря"
            value={
              filteredItems.some(({ index }) => index === selectedIndex)
                ? String(selectedIndex)
                : ''
            }
            className={styles.items}
            onChange={handleValueChange}
          >
            <option value="" hidden />
            {filteredItems.map(({ item, index }) => (
              <option value={index} key={index} title={item.description}>
                {item.name}
              </option>
            ))}
          </select>
        </>
      )}
      <div>
        <Header name="Описание шаблона" />
        <div className={styles.description}>{description}</div>
        <div>
          <Button
            className={styles.button}
            title="Применить шаблон"
            isDisabled={selectedIndex < 0}
            onClick={handleApplyClick}
          >
            <div>Применить шаблон</div>
          </Button>
        </div>
      </div>
    </div>
  ) : null;
};

export default Dictionary;
