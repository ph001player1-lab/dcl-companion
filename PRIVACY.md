# Согласие на обработку данных — версия 1.0

Текст, который пользователь видит при первом запуске (`CONSENT_VERSION` в `19_Onboarding.gs`).
При изменении текста обязательно поднимите версию — иначе непонятно, на что человек согласился.

## Русский

**Что хранится**
- События: что и когда вы ели или пили, ваше короткое описание.
- Ваши ответы о самочувствии после еды (энергия, ясность, тяжесть).
- Результаты экспериментов и карта работающих решений.
- Модель предпочтений DCL-6T с датой последнего обновления.
- Последние 20 реплик диалога — временно, перезаписываются новыми.

**Что НЕ хранится**
- Архив переписки. Диалог не сохраняется дальше кольцевого буфера.
- Фотографии. Изображение передаётся на распознавание и не сохраняется; остаётся
  только текстовое описание состава.
- Медицинские данные сверх ответов скрининга (да/нет).

**Где хранится.** Личная Google-таблица автора проекта. Не облачный сервис, не компания.

**Кто видит.** Автор проекта видит вашу модель, статистику и коды сработавших правил
безопасности. Переписку он не читает — она не архивируется.

**Передача третьим лицам.** Тексты ваших сообщений и описания фото передаются в Anthropic API
для генерации ответа. Данные не передаются никому другому и не используются для рекламы.

**Ваши права.** `/export` — выгрузить данные. `/delete_me` — удалить всё безвозвратно,
без подтверждения от автора и без возможности восстановления.

**Статус проекта.** Личный исследовательский проект физического лица, без монетизации.
Не медицинский сервис.

## English

**Stored:** consumption events, your wellbeing answers, experiment outcomes, a preference model
with timestamps, and the last 20 messages on a rolling basis.

**Not stored:** chat archive, photographs (only a textual description of contents), medical data
beyond yes/no screening answers.

**Where:** the project author's personal Google spreadsheet. Not a company, not a cloud service.

**Who sees it:** the author sees your model, statistics and safety rule codes. He does not read
your conversation — it is not archived.

**Third parties:** your message text and photo descriptions are sent to the Anthropic API to
generate replies. Nothing is shared elsewhere or used for advertising.

**Your rights:** `/export` to retrieve your data, `/delete_me` to erase everything permanently.

**Status:** a personal research project by an individual, non-commercial. Not a medical service.
