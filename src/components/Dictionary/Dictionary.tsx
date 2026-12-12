import React, { FC, ChangeEvent, useState } from 'react';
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
  description,
  className,
  onItemClick,
  onCollapseClick,
  onApplyButtonClick
}) => {
  const [search, setSearch] = useState('');
  const descriptions = window.serverData.templateDescriptions;

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter(item =>
    `${item}\n${descriptions?.[item] || ''}`.toLowerCase().includes(query)
  );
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
            size={Math.max(filteredItems.length, 1)}
            className={styles.items}
            onChange={handleValueChange}
          >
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
