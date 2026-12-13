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

interface Props {
  items: string[];
  templatesStatus: 'loading' | 'ready' | 'error';
  isOpen: boolean;
  value: string;
  className?: string;
  selection?: { name: string };
  description: string;
  onCollapseClick?(): void;
  onItemClick(name: string): void;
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
  const descriptions = window.serverData.templateDescriptions;
  const listRef = useRef<HTMLSelectElement>(null);

  useLayoutEffect(() => {
    if (!selection) return;
    const { name } = selection;
    const text = [name, descriptions?.[name] || ''].join('\n').toLowerCase();
    setSearch(previous =>
      text.includes(previous.trim().toLowerCase()) ? previous : ''
    );
  }, [selection, descriptions]);

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter(item =>
    `${item}\n${descriptions?.[item] || ''}`.toLowerCase().includes(query)
  );
  useLayoutEffect(() => {
    const list = listRef.current;
    const option = list?.selectedOptions[0];
    if (!isOpen || !list || !option || option.value !== selection?.name) return;
    const row = option.getBoundingClientRect();
    const viewport = list.getBoundingClientRect();
    if (row.top < viewport.top) {
      list.scrollTop += row.top - viewport.top;
    } else if (row.bottom > viewport.bottom) {
      list.scrollTop += row.bottom - viewport.bottom;
    }
  }, [isOpen, search, selection, templatesStatus]);

  const handleValueChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onItemClick(event.target.value);
  };
  const handleApplyClick = () => {
    const name = description
      .split('Типы аргументов:')[0]
      .split('Текст:')[1]
      .trim();
    onApplyButtonClick(value === '' ? name : value + '\n' + name);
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
              filteredItems.includes(selection?.name ?? '')
                ? selection?.name ?? ''
                : ''
            }
            className={styles.items}
            onChange={handleValueChange}
          >
            <option value="" hidden />
            {filteredItems.map(item => (
              <option value={item} key={item}>
                {item}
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
            isDisabled={!description.includes('\n')}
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
