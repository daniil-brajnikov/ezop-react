import { Ace } from 'ace-builds';

// Вставка текста у курсора редактора Ace. Возвращает false, если редактор
// ещё не готов, открыт только для чтения или текст пуст.
export const insertAtCursor = (ace: Ace.Editor | null, text: string) => {
  if (!ace || text === '' || ace.getReadOnly()) return false;
  const position = ace.getCursorPosition();
  ace.clearSelection();
  const end = ace
    .getSession()
    .getDocument()
    .insert(position, text);
  ace.moveCursorToPosition(end);
  ace.focus();
  return true;
};
