export function correction(
  action: string,
  logs: string,
  source = '',
  remainder = ''
) {
  const parts = ['ЭЗОП. Ошибка при выполнении действия «' + action + '».'];
  if (remainder) {
    const text = source.replace(/\r/g, '').replace(/\s+$/, '');
    const rest = remainder.replace(/\r/g, '').trim();
    if (text.endsWith(rest)) {
      const prefix = text.slice(0, -rest.length);
      const lines = prefix.split('\n');
      parts.push(
        'Начало необработанного остатка: строка ' +
          lines.length +
          ', столбец ' +
          (lines[lines.length - 1].length + 1) +
          '.'
      );
      const previous = prefix
        .trim()
        .split('\n')
        .pop();
      if (previous)
        parts.push('Перед остановкой разбора:\n' + previous.slice(-200));
    }
    parts.push('Начало необработанного остатка:\n' + rest.slice(0, 600));
  }
  parts.push(
    'Диагностика ядра и редактора:\n' +
      logs
        .split('\n')
        .filter(line => !/curcnpt_id:|[a-z]:[\\/]/i.test(line))
        .join('\n')
        .trim()
  );
  parts.push(
    'Объясни причину ошибки.' +
      (remainder
        ? ' Проверь первое необработанное предложение, выбор шаблонов и типы аргументов.'
        : '') +
      ' Если нужно исправить код, сохрани смысл задачи и верни весь исправленный фрагмент одним блоком Markdown с меткой ezop.'
  );
  return parts.join('\n\n');
}
