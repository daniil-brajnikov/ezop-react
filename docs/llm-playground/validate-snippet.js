/* eslint-env browser */
/*
 * Проверка ответа GigaChat ядром ЭЗОП без сохранения.
 *
 * Как пользоваться:
 * 1. Открыть интерфейс ЭЗОП в браузере, где работает чат.
 * 2. Открыть консоль разработчика (F12).
 * 3. Вставить весь этот файл и нажать Enter — появится сообщение о готовности.
 * 4. Выполнить:  await validateOntology(`текст ответа модели`)
 *    Результат: { ok: true, result } или { ok: false, error }.
 *
 * Запрос повторяет requestValidateOntology: menu_item=CC_validate_only,
 * ядро формализует и проверяет текст, но не вызывает save_concept.
 */
window.validateOntology = async function validateOntology(text) {
  if (!text || !text.trim()) {
    throw new Error('Передайте текст онтологии: validateOntology(`...`)');
  }
  const params = new URLSearchParams();
  params.append('menu_item', 'CC_validate_only');
  params.append('curcnpt_text', text);
  params.append('inset', 'CC');
  params.append('curcnpt_name', 'Проверка из Playground');
  params.append(
    'curcnpt_id',
    (window.serverData && window.serverData.curcnpt_id) || ''
  );

  const response = await fetch('/ezop/exe/editor.exe', {
    method: 'POST',
    body: params
  });
  const html = new TextDecoder('windows-1251').decode(
    await response.arrayBuffer()
  );
  const plain = new DOMParser()
    .parseFromString(html, 'text/html')
    .body.textContent.trim();
  const parts = plain.split('~~DIVIDER~~');
  const clean = value => (value || '').replace(/\[\d+\]/g, '').trim();

  const ok = clean(parts[0]) === '';
  const result = {
    ok,
    result: ok ? clean(parts[1]) : '',
    error: ok ? '' : clean(parts[1])
  };
  console.log(ok ? 'Ядро приняло текст' : 'Ядро отклонило: ' + result.error);
  return result;
};

console.log('Готово. Проверка: await validateOntology(`текст ответа модели`)');
