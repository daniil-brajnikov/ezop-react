import React, { FC } from 'react';
import styles from './style.scss';
import ReactTextareaAutocomplete from '@webscopeio/react-textarea-autocomplete';
import '@webscopeio/react-textarea-autocomplete/style.css';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/types';

export interface EditorProps {
  value?: string;
  error?: string;
  isReadOnly?: boolean;
  fontSize?: number;
  onChange(value: string): void;
}

const Item = ({ entity: name }: { entity: string }) => <div>{name}</div>;
const Loading = () => <div>Loading</div>;

const AutocompleteEditor: FC<EditorProps> = ({
  onChange,
  value = '',
  fontSize = 16,
  isReadOnly = false
}) => {
  const dictionary = useSelector((state: RootState) => state.dictionary.items);
  if (isReadOnly) {
    return (
      <textarea
        className={styles.editor}
        value={value}
        readOnly
        style={{
          fontSize: fontSize + 'px',
          lineHeight: fontSize + 5 + 'px',
          padding: 5,
          resize: 'none'
        }}
      />
    );
  }

  return (
    <ReactTextareaAutocomplete
      className={styles.editor}
      loadingComponent={Loading}
      style={{
        fontSize: fontSize + 'px',
        lineHeight: fontSize + 5 + 'px',
        padding: 5
      }}
      value={value}
      containerStyle={{
        width: '100%',
        height: '100%',
        outline: 'none'
      }}
      onChange={e => onChange(e.target.value)}
      minChar={0}
      trigger={{
        ':': {
          dataProvider: (token: string) => {
            const query = token.toLowerCase();
            return Array.from(
              new Set(dictionary.map(item => item.name))
            ).filter(name => name.toLowerCase().includes(query));
          },
          component: Item,
          output: (name: string) => name
        }
      }}
    />
  );
};

export default AutocompleteEditor;
