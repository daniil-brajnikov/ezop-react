import { DictionaryEntry } from '../../global';

const technicalNames = new Set([
  '@command .',
  '@text_question ?',
  '@list,@term',
  '@предложение @текст',
  '@команда ;',
  '@составная_команда @команда',
  '.',
  'отрицательное real_выражение',
  'слагаемое',
  'степенное real_выражение',
  'атомарное real_выражение',
  'ввести переменную',
  'new_word',
  'l_command',
  'item_set_выражение',
  'simple_set_выражение',
  'simple_bool_выражение',
  'conj_bool_выражение',
  'dizj_bool_выражение',
  'impl_bool_выражение'
]);

export function isTechnical(item: DictionaryEntry) {
  return item.source === 'kernel' && technicalNames.has(item.name.trim());
}
