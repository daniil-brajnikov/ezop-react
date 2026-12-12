import React, { FC, ChangeEvent, useEffect, useRef, useState } from 'react';
import classnames from 'classnames';
import styles from './style.scss';
import CollapseIcon from '../../icons/LeftArrowCircle.svg';
import Header from '../Header/Header';
import Button from '../Button/Button';
import { requestDictionaryItemDescription } from '../../redux/helpers/request';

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
  const [descriptions, setDescriptions] = useState<{ [name: string]: string }>(
    {}
  );
  const descriptionsRef = useRef<{ [name: string]: string }>({});
  const [indexStatus, setIndexStatus] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isOpen || templatesStatus !== 'ready') return;
    let cancelled = false;
    const loadDescriptions = async () => {
      let failed = false;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (
          !Object.prototype.hasOwnProperty.call(descriptionsRef.current, item)
        ) {
          const result = await requestDictionaryItemDescription(item);
          if (cancelled) return;
          if (result === undefined) {
            failed = true;
            break;
          } else {
            descriptionsRef.current[item] = result;
            setDescriptions({ ...descriptionsRef.current });
          }
        }
        if (cancelled) return;
        setIndexStatus(`Загрузка пояснений: ${i + 1} из ${items.length}`);
      }
      setIndexStatus(
        failed
          ? 'Не удалось загрузить все пояснения. Поиск по ним неполный. '
          : ''
      );
    };
    loadDescriptions();
    return () => {
      cancelled = true;
    };
  }, [isOpen, items, templatesStatus, retry]);

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter(item =>
    `${item}\n${descriptions[item] || ''}`.toLowerCase().includes(query)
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
        <div role="status">Загрузка шаблонов…</div>
      )}
      {templatesStatus === 'error' && (
        <div role="alert">Не удалось загрузить шаблоны. Обновите страницу.</div>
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
          {indexStatus && (
            <div role="status">
              {indexStatus}
              {indexStatus.startsWith('Не удалось') && (
                <button type="button" onClick={() => setRetry(retry + 1)}>
                  Повторить
                </button>
              )}
            </div>
          )}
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
