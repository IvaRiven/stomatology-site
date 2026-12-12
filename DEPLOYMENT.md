# Сайт стоматологического кабинета — подключение и обновление

Документ для восстановления работы после потери сессии. Всё российское, бесплатное, constant free tier Яндекс Облака.

---

## 1. Общая информация

### Локальный проект

- Папка проекта: `C:\AIProject\for_Ira\stomatology_site`
- Git-репозиторий: инициализирован, ветка `main`
- GitHub-репозиторий: `https://github.com/IvaRiven/stomatology-site`
- GitHub Pages (старый вариант, может оставаться активным): `https://ivariven.github.io/stomatology-site/`
- **Основной адрес сайта:** `https://stomkabinet39.ru/` (`www.stomkabinet39.ru` перенаправляет на него)
- **Служебный адрес шлюза (запасной):** `https://d5d6fbvg9df5q86heboo.0ly8ed4d.apigw.yandexcloud.net/`
- Неотслеживаемый файл: `assets/photo_2026-11-30_17-54-19.jpg` (на GitHub нет, намеренно не удалялся)

### Состав проекта

- `index.html` — вёрстка, стили, весь клиентский JS; форма отправляет `fetch("/api/contact")`
- `site-data.js` — все редактируемые данные (телефон, адрес, лицензия, мессенджеры, карта)
- `assets/` — 4 изображения сайта
- `public/assets/aistudio/` — портрет врача
- `server.js`, `package.json`, `bun.lock`, `.env.example` — старый Node/Express-бэкенд. На Яндекс Облаке **не используется**, но оставлен в репозитории как история
- `deploy/` — конфигурация развёртывания в Яндекс Облако (в репозитории, коммит `a6e3444`)

### Рабочие контакты (заполнены 01.12.2026)

| Канал | Значение |
|---|---|
| Телефон | `+7 (911) 463-10-29` (`tel:+79114631029`), кнопка «Позвонить» активна |
| WhatsApp | `https://wa.me/79114631029` |
| Telegram | `https://t.me/stomcabinet` |
| Email | `ipadalko@mail.ru` (`mailto:`) |
| MAX | `https://max.ru/u/f9LHodD0cOImKCXRH27OvsExwRWU-HNxbLHnoBsnHwX_SKZjv7zzD8Fyv_o` (ссылка профиля из приложения) |

---

## 2. Яндекс Облако — идентификаторы

| Параметр | Значение |
|---|---|
| Аккаунт | Yandex ID пользователя `IvaRiven` |
| Облако | `cloud-tempest-391` |
| Cloud ID | `b1g9a93ugc497tkvusun` |
| Каталог (folder) | `stomatology` |
| Folder ID | `b1g7a4mgvg5c5a9n0g19` |
| Регион | `ru` |
| Профиль CLI | `default` |
| Сервисный аккаунт | `stomatology-sa` |
| Service Account ID | `ajeunmv48ec288f570pc` |
| Роль SA | `storage.editor` на каталог `stomatology` |

### Ресурсы

| Ресурс | Имя / ID | Комментарий |
|---|---|---|
| Бакет сайта | `stomatology-site-ivariven-2026` | Публичный, включён статический веб-хостинг, `index.html` |
| Бакет заявок | `stomatology-leads-ivariven-2026` | Приватный, заявки в `leads/*.json` |
| Функция | `stomatology-contact` | Node.js 22, entrypoint `index.handler`, ID `d4es0ckkkcq8tris0v03` |
| API Gateway | `stomatology-gateway` | ID `d5d6fbvg9df5q86heboo`, домен `d5d6fbvg9df5q86heboo.0ly8ed4d.apigw.yandexcloud.net` |
| Домен | `stomkabinet39.ru` | Регистратор — Beget (`BEGET-RU`), создан 2026-12-12, оплачен до 2027-12-12. Делегирован на `ns1.yandexcloud.net`, `ns2.yandexcloud.net` |
| DNS-зона | `stomkabinet39`, ID `dnsblavhr90qm6p02884` | Публичная зона в каталоге `stomatology`. ANAME корня → служебный домен шлюза |
| Сертификат | `stomkabinet39-cert`, ID `fpqp2du9gpvlp87db547` | Let's Encrypt из Certificate Manager, домены `stomkabinet39.ru` и `www.stomkabinet39.ru`, статус `ISSUED`, действителен до 2027-03-12 (управляемый, продлевается автоматически). CNAME-записи `_acme-challenge.*` удалять нельзя |
| Подключённый домен шлюза | `stomkabinet39.ru` | `attached_domains` у шлюза; второй custom domain недоступен из-за квоты аккаунта `serverless.apiGatewaysDomains.count = 1` |
| Redirect-бакет `www` | `www.stomkabinet39.ru` | Отдельный публичный бакет Object Storage с `redirectAllRequests` на `https://stomkabinet39.ru`; HTTPS настроен тем же сертификатом через `bucket set-https`. DNS: `www` CNAME → `www.stomkabinet39.ru.website.yandexcloud.net` |
| Статический доступ S3 |Access key создан через `yc iam access-key create`, **секрет в этом файле не хранится** | Переменные `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` заданы в версии функции |

### Важно про security

- Пароль от Яндекс ID и IAM-токен здесь не хранятся.
- Секрет.static access key здесь не хранится. Если нужно пересоздать ключ — см. раздел 6.
- Если кто-то получит этот файл, он сможет только управлять ресурсами через твой уже авторизованный CLI, но не узнает пароль и секреты.

---

## 3. Подключение к Яндекс Облаку с нового места (если сессия потеряна)

### 3.1. Установка Yandex Cloud CLI (Windows)

CLI уже установлен по пути:

```
C:\Users\Ivari\yandex-cloud\bin\yc.exe
```

Если его нет на новом компьютере, установить можно так:

```powershell
iex (new-object net.webclient).downloadstring('https://storage.yandexcloud.net/yandexcloud-yc/install.ps1')
```

Перезапустить PowerShell и проверить:

```powershell
& "$env:USERPROFILE\yandex-cloud\bin\yc.exe" version
```

### 3.2. Авторизация

```powershell
yc init
```

Ответы:

1. `Pick desired action:` → **1** (Re-initialize this profile `default`)
2. `Press 'enter' to continue` → **Enter**
3. Откроется браузер — войди в Yandex ID и подтверди доступ
4. Вернись в терминал:
   - выбери облако `cloud-tempest-391`
   - выбери каталог `stomatology`
   - запрос про Compute zone → **n**
   - запрос про сервисный аккаунт → **n**

Проверка:

```powershell
yc config list
yc resource-manager cloud list
yc resource-manager folder list
```

Ожидаемые значения:

```
cloud-id:  b1g9a93ugc497tkvusun
folder-id: b1g7a4mgvg5c5a9n0g19
```

### 3.3. Быстрая проверка доступа к ресурсам

```powershell
yc storage bucket list
yc serverless function list
yc serverless api-gateway list
yc iam service-account get stomatology-sa
```

---

## 4. Ежедневное обновление сайта (самое нужное)

### 4.1. Изменил `site-data.js` (телефон, адрес, ссылки, карта)

Загрузи файл в бакет сайта:

```powershell
$yc = "$env:USERPROFILE\yandex-cloud\bin\yc.exe"

& $yc storage s3api put-object `
  --bucket stomatology-site-ivariven-2026 `
  --key site-data.js `
  --body site-data.js `
  --content-type "application/javascript; charset=utf-8" `
  --acl public-read
```

### 4.2. Изменил `index.html`

```powershell
& $yc storage s3api put-object `
  --bucket stomatology-site-ivariven-2026 `
  --key index.html `
  --body index.html `
  --content-type "text/html; charset=utf-8" `
  --acl public-read
```

### 4.3. Заменил фотографию

Важно: имя файла в `index.html` должно совпадать с `--key`.

```powershell
& $yc storage s3api put-object `
  --bucket stomatology-site-ivariven-2026 `
  --key assets/hero.jpg `
  --body assets/hero.jpg `
  --content-type "image/jpeg" `
  --acl public-read
```

Портрет врача в текущей версии использует путь:

```
public/assets/aistudio/photo_2026-11-30_17-54-19_38c9c08f.jpg
```

Если загружаешь новый портрет с другим именем — поправь `src` в `index.html` и загрузи оба файла: `index.html` и новую картинку с правильным `--key`.

### 4.4. Загрузить всё сразу (полная синхронизация)

```powershell
$yc = "$env:USERPROFILE\yandex-cloud\bin\yc.exe"
$bucket = "stomatology-site-ivariven-2026"

$files = @(
  @{p='index.html'; c='text/html; charset=utf-8'},
  @{p='site-data.js'; c='application/javascript; charset=utf-8'},
  @{p='ИНСТРУКЦИЯ.txt'; c='text/plain; charset=utf-8'},
  @{p='assets/hero.jpg'; c='image/jpeg'},
  @{p='assets/instruments.jpg'; c='image/jpeg'},
  @{p='assets/doctor-demo.jpg'; c='image/jpeg'},
  @{p='assets/interior-demo.jpg'; c='image/jpeg'},
  @{p='public/assets/aistudio/photo_2026-11-30_17-54-19_38c9c08f.jpg'; c='image/jpeg'}
)

foreach ($f in $files) {
  & $yc storage s3api put-object --bucket $bucket --key $f.p --body $f.p --content-type $f.c --acl public-read | Out-Null
  "uploaded: $($f.p)"
}
```

⚠️ В этой версии `yc storage s3api put-object` принимает `--body` как **обычный путь к файлу**, а не `@файл`. Не используй `@` и `-`.

### 4.5. Проверка после обновления

```powershell
Invoke-WebRequest -Uri "https://d5d6fbvg9df5q86heboo.0ly8ed4d.apigw.yandexcloud.net/" -UseBasicParsing | Select-Object StatusCode
```

Должно быть `200`.

---

## 5. Просмотр заявок с формы

```powershell
yc storage s3api list-objects-v2 --bucket stomatology-leads-ivariven-2026 --jq '.contents[].key'
```

Скачать конкретную заявку:

```powershell
yc storage s3api get-object `
  --bucket stomatology-leads-ivariven-2026 `
  --key "leads/2026-11-30T20-39-06-286Z-afburo.json" `
  --file lead.json
```

Или просто зайти в консоль Яндекс Облака → Object Storage → `stomatology-leads-ivariven-2026` → папка `leads`.

Форма сейчас работает в режиме `saved`: заявка сохраняется в бакет. Email-уведомления **не настроены** (см. раздел 6.3).

---

## 6. Обновление бэкенда (функции обратной связи)

### 6.1. Если менял `deploy/function/index.js` или `package.json`

Нужно создать новую версию функции. Минимальный набор переменных окружения: `LEADS_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`.

```powershell
$yc = "$env:USERPROFILE\yandex-cloud\bin\yc.exe"
$sa = & $yc iam service-account get stomatology-sa --jq '.id'

# ВАЖНО: подставь свои значения ключа. Секрет не хранится в этом файле.
$ak = "___AWS_ACCESS_KEY_ID___"
$sk = "___AWS_SECRET_ACCESS_KEY___"

& $yc serverless function version create `
  --function-name stomatology-contact `
  --runtime nodejs22 `
  --entrypoint index.handler `
  --source-path deploy\function `
  --service-account-id $sa `
  --environment "LEADS_BUCKET=stomatology-leads-ivariven-2026,AWS_ACCESS_KEY_ID=$ak,AWS_SECRET_ACCESS_KEY=$sk,SMTP_HOST=smtp.yandex.ru,SMTP_PORT=465,SMTP_SECURE=true,SMTP_USER=ivarivenn@yandex.ru,SMTP_PASS=___ПАРОЛЬ_ПРИЛОЖЕНИЯ___,CONTACT_TO_EMAIL=ipadalko@mail.ru" `
  --execution-timeout 10s `
  --memory 128MB
```

Проверка:

```powershell
yc serverless function invoke `
  --name stomatology-contact `
  --data '{"name":"Test","contact":"+79991234567","channel":"phone","message":"test","consent":true}'
```

Ожидается: `{"statusCode":200,...,"body":"{\"ok\":true,\"mode\":\"smtp\"}"}` (если SMTP настроен, см. 6.3). Если SMTP не настроен — режим `saved`.

### 6.2. Если потерял/сбросил static access key

Создать новый ключ и сразу обновить версию функции:

```powershell
$yc = "$env:USERPROFILE\yandex-cloud\bin\yc.exe"
$sa = & $yc iam service-account get stomatology-sa --jq '.id'
$key = & $yc iam access-key create --service-account-id $sa --description 's3-leads-writer-new' --format json | ConvertFrom-Json
$ak = $key.access_key.key_id
$sk = $key.secret

# Далее выполни команду из раздела 6.1 с этими $ak и $sk.
```

Старые ключи можно удалить:

```powershell
yc iam access-key list --service-account-id $sa
yc iam access-key delete <KEY_ID>
```

### 6.3. Отправка писем на email — НАСТРОЕНА И РАБОТАЕТ

Текущие значения:

| Переменная | Значение |
|---|---|
| `SMTP_HOST` | `smtp.yandex.ru` |
| `SMTP_PORT` | `465` |
| `SMTP_SECURE` | `true` |
| `SMTP_USER` | `ivarivenn@yandex.ru` |
| `SMTP_PASS` | пароль приложения Яндекса (имя `i1v9a7n4i1v9a7n4`). **Сам пароль здесь не хранится** — он задан в переменных окружения функции |
| `CONTACT_TO_EMAIL` | `ipadalko@mail.ru` |

Проверено 01 декабря 2026: тестовая заявка вернула `{"ok":true,"mode":"smtp"}` и письмо пришло на `ipadalko@mail.ru`.

⚠️ Если пересоздаёшь версию функции, обязательно передай **все** переменные из раздела 6.1, иначе SMTP отключится. Текущие значения можно прочитать командой:

```powershell
$ver = & "$env:USERPROFILE\yandex-cloud\bin\yc.exe" serverless function version get --id d4egfda1l9meo0r35g4p --format json | ConvertFrom-Json
$ver.environment.PSObject.Properties | ForEach-Object { "$($_.Name)=<есть значение>" }
```

Если письма вдруг перестанут приходить с ошибкой `EAUTH`:

1. Открой https://mail.yandex.ru/?dpda=yes#setup/client
2. Включи **«С сервера imap.yandex.ru по протоколу IMAP»** и **«Пароли приложений и OAuth-токены»**, сохрани.
3. При необходимости создай новый пароль приложения в https://passport.yandex.ru/security/app-passwords и обнови `SMTP_PASS`.

Заявка всегда сохраняется в приватный бакет **до** попытки отправки письма, поэтому при сбое SMTP она не теряется.

### 6.4. Если менял `deploy/api-gateway.yaml`

```powershell
yc serverless api-gateway update stomatology-gateway --spec deploy\api-gateway.yaml
```

Или удалить/создать заново:

```powershell
yc serverless api-gateway delete stomatology-gateway
yc serverless api-gateway create stomatology-gateway --spec deploy\api-gateway.yaml
```

Если удалял —domain изменится, нужно обновить ссылку во всех местах.

---

## 7. GitHub — как подключиться и работать с исходниками

### 7.1. Состояние

- Аккаунт: `IvaRiven`
- Репозиторий: `https://github.com/IvaRiven/stomatology-site`
- Локальная папка: `C:\AIProject\for_Ira\stomatology_site`
- Установлен **GitHub CLI** `gh` (путь добавляется в PATH при установке, при необходимости используй полный путь)
- Авторизация `gh` выполнена через keyring, токен scopes: `gist`, `read:org`, `repo`
- `git remote origin`: `https://github.com/IvaRiven/stomatology-site.git`
- Ветка: `main`, she follows `origin/main`
- Конфигурация Яндекс добавлена коммитом `a6e3444 Add Yandex Cloud deployment configuration`
- Последний задеплоенный коммит: `7d4976c style: update doctor section and contact details CSS` (блок врача с образованием и аккредитацией, подробный график приёма; `index.html` загружен в бакет 10.12.2026)
- Предыдущий деплой: `77f50df refactor(ui): update site contact info and styling` (новый заголовок intro, ФИО врача, адрес, новые фото rabochee_mesto и sterilizator, стили фото-карточек)
- Предыдущие деплои: `5754467` (реквизиты лицензии), `ef1b122` (новые услуги, 3-колоночная сетка)

### 7.2. Проверка подключения

```powershell
gh auth status
git remote -v
git status --short --branch
```

Если `gh` не находится в PATH:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine')
gh auth status
```

Если Git говорит `Invalid username or token`:

```powershell
gh auth setup-git
git push
```

### 7.3. Если потерял авторизацию в `gh`

```powershell
gh auth login --hostname github.com --web --git-protocol https
```

Открой ссылку, введи одноразовый код, подтверди **Authorize**. Затем:

```powershell
gh auth setup-git
```

### 7.4. Обычный рабочий цикл

```powershell
git status
git add .
git commit -m "Описание изменений"
git push
```

### 7.5. Подтянуть изменения с GitHub на локальный компьютер

```powershell
git fetch origin
git pull --ff-only origin main
```

Если нужно принудительно привести локальные файлы к GitHub (осторожно — потеря локальных правок):

```powershell
git fetch origin
git reset --hard origin/main
```

### 7.6. Клонирование на новый компьютер

```powershell
gh auth login
gh repo clone IvaRiven/stomatology-site
cd stomatology-site
```

---

## 8. Важные замечания и подводные камни

1. **Сайт сейчас двухсистемный.** GitHub Pages всё ещё может работать по старому адресу, но основной — Яндекс Облако. Изменения нужно загружать в Object Storage (раздел 4), а не только в GitHub.
2. **Изменения в GitHub НЕ попадают автоматически на сайт Яндекса.** Нужно либо вручную загрузить файлы по инструкции из раздела 4, либо настроить GitHub Actions (пока не настроено).
3. `site-data.js` до сих пор содержит плейсхолдеры `[Укажите ...]` и демо-ссылки на мессенджеры — перед показом пациентам заполнить.
4. Фото врача — демонстрационное и не соответствует пропорции 3:4; заменить.
5. Собственный домен `stomkabinet39.ru` зарегистрирован в Beget: 199 ₽ за первый год, продление — 420 ₽/год. DNS-зона в Yandex Cloud тарифицируется отдельно (~43 ₽/мес). Не удаляйте зону, CNAME-записи `_acme-challenge.*`, сертификат и redirect-бакет `www.stomkabinet39.ru` — иначе перестанут работать HTTPS и автопродление сертификата. В Beget следите за автопродлением домена и не привязывайте карту к хостингу «Старт».
6. Free tier constants: 1 ГБ Object Storage, 100 ГБ исходящего трафика, 1 млн вызовов функций, 100 тыс. запросов API Gateway в месяц. Лимиты обнуляются каждый календарный месяц.
7. `ИНСТРУКЦИЯ.txt` в корне — старая инструкция для владельца; актуальная техническая информация — этот файл.
8. Файл `deploy/` добавлен в Git, но **не содержит секретов** — только IDs и шаблоны.

---

## 9. Чек-лист «мы потеряли сессию, надо продолжить»

1. Открыть PowerShell в `C:\AIProject\for_Ira\stomatology_site`.
2. `yc config list` → убедиться, что cloud-id/folder-id те, что в разделе 2.
3. Если нет — `yc init` по разделу 3.2.
4. `gh auth status` → убедиться, что вход в GitHub есть.
5. Открыть сайт: `https://stomkabinet39.ru/` (запасной служебный адрес — `https://d5d6fbvg9df5q86heboo.0ly8ed4d.apigw.yandexcloud.net/`)
6. Проверить заявки: раздел 5.
7. Для изменений — раздел 4 (сайт) или раздел 6 (функция).
8. Для работы с кодом — раздел 7 (GitHub).
