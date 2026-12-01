<?php
/*
 * Проверка промпта чата без Drupal: подсчёт токенов и один запрос к GigaChat.
 *
 * Запуск (PHP 5.2 из XAMPP):
 *   php check.php tokens
 *   php check.php gen "Опиши онтологию складского учёта: товары, поставщики." 700
 *   php check.php gen @task.txt 2000
 *
 * Кириллицу в аргументах PowerShell передаёт в кодировке консоли и ломает,
 * поэтому длинный текст задачи лучше держать в файле UTF-8 и передавать
 * его как @путь\к\файлу.
 *
 * Первая команда считает токены запроса, вторая делает один запрос с боевым
 * системным промптом и печатает finish_reason, размер и конец ответа.
 * Полный ответ сохраняется во временный файл, путь печатается в конце.
 *
 * Ключ и сертификат читаются с этой машины, как в llm_chat.php. В репозиторий
 * они не попадают.
 */

$KEY_PATH = 'C:/Users/asus/gckey.txt';
$CA_PATH = 'C:/Users/asus/russian_trusted_root_ca_pem.crt';
$PROMPT = dirname(__FILE__) . '/prompt-baseline.json';
$MODEL = 'GigaChat-3-Ultra';

function check_curl($url, $headers, $body, $ca) {
  $tmp = tempnam(sys_get_temp_dir(), 'ezopchk');
  file_put_contents($tmp, $body);
  $cfg = 'url = "' . $url . "\"\nrequest = \"POST\"\n";
  foreach ($headers as $h) $cfg .= 'header = "' . str_replace('"', '\\"', $h) . "\"\n";
  $cfg .= 'data-binary = "@' . str_replace('\\', '/', $tmp) . "\"\n";
  $cfg .= 'cacert = "' . $ca . "\"\nconnect-timeout = 15\nmax-time = 120\nsilent\n";
  $descr = array(0 => array('pipe', 'r'), 1 => array('pipe', 'w'), 2 => array('pipe', 'w'));
  $p = proc_open('"C:/Windows/System32/curl.exe" --config -', $descr, $pipes);
  if (!is_resource($p)) return FALSE;
  fwrite($pipes[0], $cfg);
  fclose($pipes[0]);
  $out = stream_get_contents($pipes[1]);
  fclose($pipes[1]);
  fclose($pipes[2]);
  proc_close($p);
  unlink($tmp);
  return $out;
}

function check_rquid() {
  return sprintf('%08x-%04x-4%03x-%04x-%012x', mt_rand(0, 0xffffffff), mt_rand(0, 0xffff), mt_rand(0, 0x0fff), mt_rand(0, 0x3fff) + 0x8000, mt_rand(0, 0xffffffff));
}

function check_token($key, $ca) {
  $out = check_curl('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', array(
    'Authorization: Basic ' . $key,
    'Content-Type: application/x-www-form-urlencoded',
    'Accept: application/json',
    'RqUID: ' . check_rquid()
  ), 'scope=GIGACHAT_API_PERS', $ca);
  $data = json_decode($out, TRUE);
  return empty($data['access_token']) ? '' : $data['access_token'];
}

function check_chars($text) {
  return preg_match_all('/[\x00-\x7F]|[\xC0-\xFF][\x80-\xBF]*/', $text, $m);
}

$command = isset($argv[1]) ? $argv[1] : 'tokens';
$key = trim(@file_get_contents($KEY_PATH));
if ($key == '') { fwrite(STDERR, "Не найден ключ: $KEY_PATH\n"); exit(1); }
$token = check_token($key, $CA_PATH);
if ($token == '') { fwrite(STDERR, "Не удалось получить токен GigaChat\n"); exit(1); }

$prompt = json_decode(file_get_contents($PROMPT), TRUE);
if (empty($prompt['system'])) { fwrite(STDERR, "Не прочитан системный промпт: $PROMPT\n"); exit(1); }

if ($command == 'tokens') {
  $user = 'Составь онтологию для предметной области «складской учёт».';
  $body = json_encode(array('model' => $MODEL, 'input' => $prompt['system'] . "\n" . $user));
  $out = check_curl('https://api.giga.chat/v1/tokens/count', array(
    'Authorization: Bearer ' . $token,
    'Content-Type: application/json',
    'Accept: application/json'
  ), $body, $CA_PATH);
  $data = json_decode($out, TRUE);
  if (empty($data['tokens'])) { fwrite(STDERR, "Ошибка подсчёта: " . substr($out, 0, 200) . "\n"); exit(1); }
  echo 'Системный промпт: ' . check_chars($prompt['system']) . " символов\n";
  echo 'Запрос с сообщением: ' . $data['tokens'] . " токенов\n";
  echo 'Лимит ответа в промпте: ' . $prompt['maxTokens'] . " токенов\n";
  exit(0);
}

if ($command == 'gen') {
  $user = isset($argv[2]) ? $argv[2] : 'Опиши онтологию складского учёта: товары, поставщики, остатки на складе.';
  if (substr($user, 0, 1) == '@') {
    $path = substr($user, 1);
    $user = @file_get_contents($path);
    if ($user === FALSE) { fwrite(STDERR, "Не прочитан файл задачи: $path\n"); exit(1); }
    $user = preg_replace('/^\xEF\xBB\xBF/', '', trim($user));
  }
  $max = isset($argv[3]) ? (int) $argv[3] : (int) $prompt['maxTokens'];
  $body = json_encode(array(
    'model' => $MODEL,
    'messages' => array(
      array('role' => 'system', 'content' => $prompt['system']),
      array('role' => 'user', 'content' => $user)
    ),
    'temperature' => 0.2,
    'max_tokens' => $max
  ));
  $out = check_curl('https://api.giga.chat/v1/chat/completions', array(
    'Authorization: Bearer ' . $token,
    'Content-Type: application/json',
    'Accept: application/json'
  ), $body, $CA_PATH);
  $data = json_decode($out, TRUE);
  if (empty($data['choices'][0]['message']['content'])) {
    fwrite(STDERR, "Нет ответа: " . substr($out, 0, 300) . "\n");
    exit(1);
  }
  $choice = $data['choices'][0];
  $content = $choice['message']['content'];
  $file = sys_get_temp_dir() . '/ezop_reply_' . date('Ymd_His') . '.txt';
  file_put_contents($file, $content);
  echo 'Символов: ' . check_chars($content) . "\n";
  echo 'finish_reason: ' . $choice['finish_reason'] . "\n";
  echo 'usage: ' . json_encode($data['usage']) . "\n";
  echo 'конец ответа: ' . substr($content, -160) . "\n";
  echo 'сохранено: ' . $file . "\n";
  exit(0);
}

fwrite(STDERR, "Команды: tokens | gen \"текст задачи\" [max_tokens]\n");
exit(1);
