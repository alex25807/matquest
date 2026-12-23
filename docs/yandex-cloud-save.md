# Облачное сохранение МатКвеста через Яндекс

Игра по-прежнему хранит прогресс в **этом браузере** (`matquest_data` и запасная копия `matquest_data_backup`). Яндекс ID — опциональная копия на аккаунт. Пока URL функции не прописан в сборке, облако **выключено**, ребёнок играет как раньше.

На живом сайте [https://alex25807.github.io/matquest](https://alex25807.github.io/matquest) облако уже включено: в GitHub repository Variables заданы `VITE_YANDEX_FUNCTION_URL` и `VITE_YANDEX_CLIENT_ID`.

ClientID отдельного OAuth-приложения МатКвеста (публичный, секрета нет):

`2a9bc431c1fd4912a8d060646b5b6f8c`

Redirect URI:

`https://alex25807.github.io/matquest/`

Права: только **логин и имя** (`login:info`). Вход — implicit flow: токен остаётся в браузере, client secret не нужен.

Живая функция:

`https://functions.yandexcloud.net/d4eggkob74noufmgib77`

Имя: `matquest-save`. Таблица: `matquest_saves` в Serverless YDB `neon-english`. Сервисный аккаунт: `neon-english-save`.

Ниже — шаги под уже существующую инфраструктуру Neon English (база и сервисный аккаунт общие, таблица и функция свои, чтобы сейвы двух игр не пересекались). OAuth-приложение у МатКвеста **своё**: callback МатКвеста в приложение Neon English не добавляем.

---

## 1. OAuth-приложение Яндекс ID для МатКвеста

У МатКвеста отдельное приложение на [oauth.yandex.ru](https://oauth.yandex.ru/). Во второе Callback URI приложения Neon English его добавить не получилось — и не нужно.

1. Создайте (или откройте) приложение **именно для МатКвеста**, не Neon English.
2. **Callback URI** — только:

`https://alex25807.github.io/matquest/`

3. Права: `login:info`. Платформа: веб-сервисы. Client secret не используется.
4. ClientID пропишите в код / GitHub Variable `VITE_YANDEX_CLIENT_ID`. Текущее значение по умолчанию в клиенте — `2a9bc431c1fd4912a8d060646b5b6f8c`.

---

## 2. Таблица в существующей YDB

База `neon-english` уже есть. Новая таблица — `matquest_saves` (не `saves`).

1. [console.yandex.cloud](https://console.yandex.cloud/) → каталог → **YDB** → база `neon-english`.
2. Вкладка **Навигация** / **SQL** / **Query editor** → вставьте и выполните (файл `cloud/yandex-function/saves.sql`):

```sql
CREATE TABLE matquest_saves (
    user_id Utf8 NOT NULL,
    save_rev Uint64,
    state_json Utf8,
    updated_at Timestamp,
    PRIMARY KEY (user_id)
);
```

3. На вкладке **Обзор** скопируйте (понадобятся функции):
   - **Эндпоинт** — кусок *до* `/?database=`, вида `grpcs://ydb.serverless.yandexcloud.net:2135`
   - **База данных** — кусок *после* `/?database=`, вида `/ru-central1/b1g…/etn…`

Одна строка на пользователя Яндекса.

---

## 3. Функция `matquest-save`

Сервисный аккаунт `neon-english-save` уже есть (роли `ydb.editor` и при необходимости `functions.functionInvoker`). Ключи в код не кладём: функция ходит в YDB через метаданные.

Живая функция: `https://functions.yandexcloud.net/d4eggkob74noufmgib77`. Если поднимаете заново:

1. **Cloud Functions** → **Создать функцию**.
2. Имя: `matquest-save`.
3. **Создать версию**:
   - Среда: **nodejs18** / **nodejs20** / **nodejs22** (любая ≥ 18).
   - Точка входа: `index.handler`
   - Таймаут: `5–8 с`, память: `128 МБ`.
   - **Сервисный аккаунт**: `neon-english-save`.
   - Переменные окружения:
     - `YDB_ENDPOINT` = эндпоинт из шага 2
     - `YDB_DATABASE` = путь базы
     - `YDB_TABLE` = `matquest_saves` (можно не задавать: это значение по умолчанию)
   - Исходный код: zip **из папки** `cloud/yandex-function/` со файлами:
     - `index.js`
     - `handler.js`
     - `ydbStore.js`
     - `package.json`
   - `node_modules` в zip **не кладите**: платформа сама поставит `ydb-sdk`.
4. Сохраните версию, дождитесь **Active**.
5. Включите **публичный вызов**. Это не открывает сейвы всем: функция проверяет OAuth через `https://login.yandex.ru/info`. Без токена — 401.

Ссылка:

`https://functions.yandexcloud.net/<FUNCTION_ID>`

Заголовок `Authorization` платформа с прямого URL **вырезает**, поэтому клиент шлёт токен ещё и как `X-Yandex-OAuth`.

Проверка:

```bash
curl -i \
  -H "Origin: https://alex25807.github.io" \
  -H "X-Yandex-OAuth: <OAuth-токен>" \
  "https://functions.yandexcloud.net/d4eggkob74noufmgib77"
```

Ожидание: `404` и `{"error":"empty"}` — база жива, сейва ещё нет. `401` — токен не принят. `502` + `"ydb"` — эндпоинт/роли/таблица.

---

## 4. CORS

Функция отвечает CORS **только** для `https://alex25807.github.io`. Локальный `npm run dev` к живой функции не ходит (origin `http://localhost:3000`). Это нормально: тесты мокают сеть.

---

## 5. API Gateway (необязательно)

Если нужен короткий URL:

1. **API Gateway** → **Создать шлюз**.
2. Спецификация: `cloud/yandex-function/openapi.yaml`, замените `<FUNCTION_ID>` и `<SA_ID_FOR_INVOKE>` (id `neon-english-save`).
3. URL шлюза — это `VITE_YANDEX_FUNCTION_URL`.

На живом сайте шлюз не обязателен: клиент ходит на прямой URL функции из шага 3.

---

## 6. Переменные GitHub и выкладка

Клиент читает Vite-переменные (см. `.env.example`):

| Переменная | Что |
| --- | --- |
| `VITE_YANDEX_FUNCTION_URL` | HTTPS функции **или** API Gateway. Пусто = облако выключено. Живое значение: `https://functions.yandexcloud.net/d4eggkob74noufmgib77` |
| `VITE_YANDEX_CLIENT_ID` | ClientID приложения МатКвеста. По умолчанию в коде `2a9bc431c1fd4912a8d060646b5b6f8c` |
| `VITE_YANDEX_REDIRECT_URI` | По умолчанию `https://alex25807.github.io/matquest/` |

Это публичные значения. Секреты YDB, ключи сервисного аккаунта и OAuth client secret сюда не входят.

### Сайт на GitHub Pages

Сборка в `.github/workflows/deploy.yml` подхватывает **Variables** репозитория (вкладка Variables, не Secrets):

1. GitHub → репозиторий → **Settings** → **Secrets and variables** → **Actions** → вкладка **Variables**.
2. `VITE_YANDEX_FUNCTION_URL` = URL функции.
3. `VITE_YANDEX_CLIENT_ID` = ClientID приложения МатКвеста.
4. При необходимости `VITE_YANDEX_REDIRECT_URI` (иначе берётся значение по умолчанию из кода).
5. Пуш в `main` (или **Actions** → Deploy → Run workflow). Без `VITE_YANDEX_FUNCTION_URL` сборка как раньше: только `localStorage`.

В настройках игры: **Выключено** / **Яндекс ID**. Пока переменная URL не задана, пункт «Яндекс ID» серый.

### Локально

Скопируйте `.env.example` в `.env.local` и пропишите URL. Файл в git не попадёт. К живой функции с `localhost` CORS не пустит.

---

## Что делает функция

1. Берёт OAuth-токен (`X-Yandex-OAuth` или `Authorization: OAuth …`).
2. Спрашивает Яндекс: `GET https://login.yandex.ru/info?format=json`.
3. По `id` пользователя читает/пишет одну строку в `matquest_saves`.
4. Правило `saveRev`: большее побеждает. Меньшее без `force` → HTTP 409. Сброс и восстановление копии шлют `force: true`.
5. В JSON-ответе есть `user` (`id`, `login`, `name`) — игра показывает, кто вошёл.

---

## Если что-то не так

| Симптом | Что проверить |
| --- | --- |
| Сайт как раньше, облака нет | Пустой `VITE_YANDEX_FUNCTION_URL` — так и задумано |
| CORS error в браузере | Origin должен быть ровно `https://alex25807.github.io` |
| 401 | Токен, права `login:info`, Redirect URI совпадает с **приложением МатКвеста** |
| Redirect URI «уже занят» / нельзя добавить в Neon English | Норма: у МатКвеста своё OAuth-приложение |
| 502 `"ydb"` | `YDB_ENDPOINT` / `YDB_DATABASE`, роль `ydb.editor`, таблица `matquest_saves`, сервисный аккаунт привязан к **версии** функции |
| 403 на прямом URL функции | Функция не публичная |
| `Authorization` пустой в логах функции | Норма для `functions.yandexcloud.net`; смотрите `X-Yandex-OAuth` |
| Сейв Neon English пропал / перепутался | У МатКвеста своя таблица `matquest_saves` и функция `matquest-save` |
