// Russian texts of the interface: the same English keys as the French dictionary of i18n.ts.
// Not proofread by a native speaker yet: offered in the options, never picked by "auto" (see applyLanguage).
//
// Written with "вы" in lower case or impersonal wording, short labels, quotes «».
// A count followed by a word is written {n} {n|день|дня|дней} (1 · 2–4 · 5+, see fill in i18n.ts).
// Game terms follow the game's Russian client: ru.pathofexile.com (trade2 data) and the game files (RePoE).
//
// Glossary
//   modifier, prefix, suffix      свойство, префикс, суффикс
//   affix tier                    тир ("T1" stays T1; the client's «уровень» reads as the item level here)
//   base                          основа
//   rarity                        обычный, волшебный, редкий, уникальный
//   corrupted, mirrored           осквернённый, отражённый
//   fractured, sanctified         расколотый, освящённый
//   desecrated, unrevealed        очернённый, нераскрытый
//   crafted (modifier)            ремесленное
//   currency                      валюта
//   omen, essence, rune           предзнаменование, сущность, руна
//   augment, socket, soul core    усилитель, гнездо, ядро душ
//   flask, charm                  флакон, оберег
//   jewel, gem                    самоцвет, камень
//   waystone, tablet              путевой камень, плитка
//   quality, item level           качество, уровень предмета
//   hideout                       убежище (the /hideout command is kept)
//   Well of Souls                 Колодец душ
//   Reforging Bench               верстак для перековки
//   DPS                           УВС
//
// Left in English because no official Russian name was found: "The Withered Willow", "otherworldly modifiers",
// and the labels of the crafting chart (BIG MOD, NICE MODS, FINAL MOD).
// Translated here although the game itself leaves it in English: the upgrading Forgemarks («улучшающая»).
export const RU: Record<string, string> = {
  "Choose title, format and screen style before saving. New notes start with transparent backgrounds. Save plain text, bullets or tasks locally, each with a title; deleting a note asks for confirmation. Pin styled screen notes, with or without their title; drag or resize them while the main menu is focused; otherwise they lock and let clicks pass through.":
    "Выберите заголовок, формат и стиль на экране до сохранения. Новые заметки создаются с прозрачным фоном. Сохраняйте на этом компьютере обычный текст, маркированные списки или задачи, каждую заметку со своим заголовком; удаление нужно подтвердить. Закрепляйте оформленные заметки на экране, с заголовком или без; перемещайте их и меняйте размер, пока активно главное меню; в остальное время они заблокированы и пропускают щелчки.",
  "Choose title, format and screen style under New text, then choose Save text. Background opacity is always available; new notes start at 0 (transparent background, visible text). Cancel discards unsaved changes. Edit text updates an entry; Delete asks for confirmation, then removes it. Saved entries persist locally on this device.":
    "Выберите заголовок, формат и стиль на экране в разделе «Новый текст», затем «Сохранить текст». Непрозрачность фона доступна всегда; у новых заметок она равна 0 (прозрачный фон, видимый текст). «Отмена» отбрасывает несохранённые изменения. «Изменить текст» обновляет запись; «Удалить» просит подтверждения и удаляет её. Сохранённые записи остаются на этом компьютере.",
  "Delete this note?": "Удалить эту заметку?",
  "Refresh reads the fixed stash tab open in the game and recognises it by itself: Currency, Expedition, Breach, Abyss, Fragments, Essences, Delirium, Ritual, runes and other socketable items. Each click reads one tab, or one of its pages: the others keep their last reading, and the total adds them all. Send /played returns to Wealth with its result while the game remains in front. Refresh stays a separate click.": "«Обновить» читает открытую в игре особую вкладку тайника и сама её распознаёт: валюта, Экспедиция, Разлом, Бездна, Фрагменты, Сущности, Делириум, Ритуал, руны и другие предметы для гнёзд. Каждый щелчок читает одну вкладку или одну её страницу: остальные сохраняют последнее чтение, а итог складывает их все. «Отправить /played» возвращает в «Богатство» с результатом, а игра остаётся на переднем плане. «Обновить» — отдельный щелчок.",
  "Send /played sends the existing command once and waits up to 5 seconds for Client.txt. Wealth returns with success or an error while the game remains in front; Refresh stays a separate click.":
    "«Отправить /played» один раз отправляет эту команду и ждёт Client.txt до 5 секунд. «Богатство» возвращается с результатом или ошибкой, а игра остаётся на переднем плане; «Обновить» — отдельный щелчок.",
  "Closing, minimizing or leaving Wealth cancels the automatic return. Switching to another application prevents focus being taken: reopen Wealth manually to see the result. A late answer never reopens it or sends another command.":
    "Если закрыть, свернуть или покинуть «Богатство», автоматический возврат отменяется. При переходе в другое приложение фокус не перехватывается: откройте «Богатство» вручную, чтобы увидеть результат. Запоздалый ответ никогда не открывает его снова и не отправляет другую команду.",
  "Theme": "Тема",
  "Original": "Исходная",
  "Changes all windows immediately. Screen note styles and item colors stay yours.":
    "Сразу меняет все окна. Стили заметок на экране и цвета предметов остаются вашими.",
  "Quit LazyPoe2 when Path of Exile 2 closes": "Закрывать LazyPoe2 вместе с Path of Exile 2",
  "After the game has run, LazyPoe2 quits once it stays closed for 10 seconds, so a restart doesn't count.":
    "После того как игра была запущена, LazyPoe2 закрывается, когда она остаётся закрытой 10 секунд, поэтому перезапуск не считается.",
  "To have LazyPoe2 quit with the game, tick Quit LazyPoe2 when Path of Exile 2 closes in Options (off by default; it waits 10 seconds after the game closes).":
    "Чтобы LazyPoe2 закрывался вместе с игрой, включите «Закрывать LazyPoe2 вместе с Path of Exile 2» в настройках (по умолчанию выключено; ждёт 10 секунд после закрытия игры).",
  "Hide from screen (stays in Notepad)": "Убрать с экрана (останется в блокноте)",
  "Title": "Заголовок",
  "Note {n}": "Заметка {n}",
  "Show title on screen note": "Показывать заголовок в заметке на экране",
  "Note format": "Формат заметки",
  "Plain text": "Обычный текст",
  "Bullet list": "Маркированный список",
  "Task list": "Список задач",
  "Completed": "Выполнено",
  "List item": "Пункт списка",
  "Priority": "Приоритет",
  "Low": "Низкий",
  "High": "Высокий",
  "Add item": "Добавить пункт",
  "Hide screen note": "Скрыть заметку на экране",
  "Show screen note": "Показать заметку на экране",
  "Screen note style": "Стиль заметки на экране",
  "Font": "Шрифт",
  "Font size": "Размер шрифта",
  "Width": "Ширина",
  "Height": "Высота",
  "Text color": "Цвет текста",
  "Sans serif": "Без засечек",
  "Serif": "С засечками",
  "Monospace": "Моноширинный",
  "Drag to move · Edit in Notepad": "Перетащите, чтобы переместить · Изменить в блокноте",
  "Drag the edges or this corner to resize":
    "Тяните за края или за этот угол, чтобы изменить размер",
  "Screen notes stay visible. Drag with the main menu focused; otherwise locked and clicks pass through. Edit tasks here.":
    "Заметки остаются на экране. Их можно перетаскивать, пока активно главное меню; в остальное время они заблокированы и пропускают щелчки. Задачи изменяются здесь.",
  "Give each note a title to recognize it in Notepad (untitled notes show as Note 1, Note 2…); tick Show title on screen note to add it as a header on the screen note. Choose plain text, bullets or tasks with a priority per line. Show screen note keeps it visible; while the main menu is focused, drag it to move it, or drag its edges or bottom-right corner to resize it (each note keeps its own size). Otherwise the whole note is locked and clicks pass through. Edit tasks and style in Notepad, or double-click an unlocked screen note to open it there; Hide screen note, the × on an unlocked screen note, or Delete removes it from the screen; only Delete, once confirmed, erases it from Notepad.":
    "Дайте каждой заметке заголовок, чтобы узнавать её в блокноте (заметки без заголовка называются «Заметка 1», «Заметка 2»…); включите «Показывать заголовок в заметке на экране», чтобы он был и там. Выберите обычный текст, маркированный список или задачи с приоритетом у каждой строки. «Показать заметку на экране» оставляет её видимой; пока активно главное меню, перетаскивайте её, а за края или правый нижний угол меняйте размер (у каждой заметки свой). В остальное время заметка заблокирована и пропускает щелчки. Изменяйте задачи и стиль в блокноте или дважды щёлкните разблокированную заметку на экране, чтобы открыть её там; «Скрыть заметку на экране», × на разблокированной заметке или «Удалить» убирают её с экрана; только «Удалить» после подтверждения стирает её из блокнота.",
  "Minimal": "Минимализм",
  "Amethyst and gold": "Аметист и золото",
  "Stained glass": "Витраж",
  "Stained slate": "Витраж и сланец",
  "Slate and gold": "Сланец и золото",
  "Choose Stained slate (default: coloured glass on dark stone), Stained glass, Slate and gold (sober: dark stone, thin gold lines), Amethyst and gold, or Minimal in Options > Language and window. The theme is saved for all windows; screen note styles and the colours you chose are preserved.":
    "Выберите «Витраж и сланец» (по умолчанию: цветное стекло на тёмном камне), «Витраж», «Сланец и золото» (строгая: тёмный камень, тонкие золотые линии), «Аметист и золото» или «Минимализм» в «Настройки > Язык и окно». Тема сохраняется для всех окон; стили заметок на экране и выбранные вами цвета не меняются.",
  "Choose English, French, Spanish, Russian, Korean or Traditional Chinese in Options > Language and window. An item copied from a game in one of these languages is read whatever the interface language. Spanish, Russian, Korean and Traditional Chinese are in beta: translated by AI, in languages the developer doesn't speak. Mistakes are likely and some names can stay in English: please report them on GitHub or Discord, with the buttons under the language.":
    "Выберите английский, французский, испанский, русский, корейский или традиционный китайский в «Настройки > Язык и окно». Предмет, скопированный из игры на любом из этих языков, читается при любом языке интерфейса. Испанский, русский, корейский и китайский переводы — бета: они сделаны ИИ, а разработчик не говорит на этих языках. Ошибки вероятны, некоторые названия могут остаться на английском: пожалуйста, сообщайте о них на GitHub или в Discord кнопками под выбором языка.",
  "Open Notepad from the main window or assign its shortcut in Options → Shortcuts; no key is assigned by default.":
    "Откройте блокнот из главного окна или назначьте ему клавишу в «Настройки → Горячие клавиши»; по умолчанию клавиши нет.",
  "Copy puts the exact saved text on the clipboard. You can prepare regex rules with poe.re; Notepad never runs regex automatically or sends text to the game.":
    "«Копировать» помещает сохранённый текст в буфер обмена без изменений. Регулярные выражения можно подготовить на poe.re; блокнот никогда не выполняет их сам и не отправляет текст в игру.",
  "Notepad": "Блокнот",
  "Open saved texts and regex rules. Not set by default.":
    "Открыть сохранённые тексты и регулярные выражения. По умолчанию не назначено.",
  "Save and copy your regex rules from sites like":
    "Сохраняйте и копируйте свои регулярные выражения с сайтов вроде",
  "Any text is welcome. Stored only on this device.":
    "Подойдёт любой текст. Хранится только на этом компьютере.",
  "New text": "Новый текст",
  "Edit text": "Изменить текст",
  "Save text": "Сохранить текст",
  "No saved texts yet.": "Сохранённых текстов пока нет.",
  "Copied to clipboard.": "Скопировано в буфер обмена.",
  "Could not copy. Try again.": "Не удалось скопировать. Попробуйте ещё раз.",
  "Could not open the browser.": "Не удалось открыть браузер.",
  "Save or cancel this text first.": "Сначала сохраните или отмените этот текст.",
  "This note was deleted. Your text is still here: Save text makes a new note of it.": "Эта заметка удалена. Ваш текст остался здесь: «Сохранить текст» создаст из него новую заметку.",
  "Could not save the text. Your changes are still here.":
    "Не удалось сохранить текст. Ваши изменения остались здесь.",
  "Open this item on poe.ninja": "Открыть этот предмет на poe.ninja",
  "Gear score": "Оценка экипировки",
  "Potential {n} ({free} free)": "Потенциал {n} (свободно: {free})",
  "The score this item would have if its free slots were filled with modifiers as good, on average, as the ones it has. The verdict follows it. It is an estimate, not a promise of what crafting will give.": "Оценка, которую получил бы предмет, если заполнить его свободные места свойствами в среднем такими же хорошими, как уже имеющиеся. Вердикт следует за потенциалом. Это прикидка, а не обещание результата крафта.",
  "Gear score potential: an unfinished item also shows the score it would have if its free slots were filled with modifiers as good, on average, as the ones it has. Its verdict and colour then follow the potential. It is an estimate, not a promise of what crafting will give. It needs at least 3 modifiers with points, and an item that can still be modified. The comparison, your saved gear and the price check's listings keep the score alone.": "Потенциал оценки экипировки: у незаконченного предмета показана и оценка, которую он получил бы, если заполнить его свободные места свойствами в среднем такими же хорошими, как уже имеющиеся. Вердикт и цвет тогда следуют за потенциалом. Это прикидка, а не обещание результата крафта. Нужны хотя бы 3 свойства с очками и предмет, который ещё можно изменить. Сравнение, ваша сохранённая экипировка и предложения проверки цены используют только оценку.",
  "Each modifier's tier is worth points, added up with a verdict. An unfinished item also shows its potential: the score it would have with its free slots filled as well as the others. Points and verdicts are yours to change in Options → Item check.": "Тир каждого свойства даёт очки, их сумма получает вердикт. У незаконченного предмета показан и потенциал: оценка, которую он получил бы, если заполнить свободные места так же хорошо, как остальные. Очки и вердикты меняются в Настройки → Проверка предмета.",
  "This item": "Этот предмет",
  "Gear score of this listing, by your item check points":
    "Оценка экипировки этого предложения по вашим очкам из проверки предметов",
  "Off": "Выкл.",
  "Rarity": "Редкость",
  "Any rarity (no filter)": "Любая редкость (без фильтра)",
  "Only items of this rarity, as on the trade site":
    "Только предметы этой редкости, как на торговом сайте",
  "no price": "нет цены",
  "A gem poe.ninja has no price for shows See the price: click it to search the trade site once for that gem, at the level written on its line, or at every level when there is none. The price is the middle one of the five cheapest sellers: what they ask, not what it sells for. With such a button, the labels stay up to 20 seconds, longer while it searches. Your other clicks still go to the game.": "У камня без цены на poe.ninja есть кнопка «Узнать цену»: щелчок один раз ищет этот камень на сайте торговли — того уровня, что указан в строке, или всех уровней, если он не указан. Цена — средняя по порядку у пяти самых дешёвых продавцов: сколько они просят, а не за сколько он продаётся. С такой кнопкой метки остаются до 20 секунд, а во время поиска дольше. Остальные щелчки по-прежнему идут в игру.",
  "On the Runeshape tome, a gem poe.ninja has no price for has a button: one click searches the trade site for it, once. The labels then stay up to 20 seconds, longer while it searches.": "В томе рунотворческих узоров у камня без цены на poe.ninja есть кнопка: щелчок один раз ищет его на сайте торговли. Метки тогда остаются до 20 секунд, а во время поиска дольше.",
  "{n} modifiers": "модификаторов: {n}",
  "{n} modifiers, one of them Desecrated": "модификаторов: {n}, один из них очернённый",
  "as many as this one: prefixes {p}, suffixes {s}": "как у этого: префиксов {p}, суффиксов {s}",
  "not known": "неизвестно",
  "Its minimum and maximum aren't known: this waystone shows more than its modifiers can give today.": "Минимум и максимум неизвестны: этот путевой камень показывает больше, чем сейчас могут дать его модификаторы.",
  "Minimum and maximum of a Rare waystone of this tier": "Минимум и максимум редкого путевого камня этого тира",
  "Minimum and maximum of a Magic waystone of this tier": "Минимум и максимум волшебного путевого камня этого тира",
  "Added up from the game's modifiers. Delirium and corruption aren't counted.": "Сумма модификаторов из данных игры. Делириум и осквернение не учтены.",
  "The first limits are only an estimate, from every possible set of 6 modifiers: change them as you like.": "Начальные пределы — лишь оценка по всем возможным наборам из 6 модификаторов: меняйте их как хотите.",
  "Hover one of these stats to see the lowest and the highest it can be on a waystone of that tier with 6 modifiers, and with as many as yours. It is added up from the game's modifiers; revives and monster level have none, so theirs isn't shown.": "Наведите курсор на показатель, чтобы увидеть его наименьшее и наибольшее возможное значение на камне этого тира с 6 модификаторами и с тем же их числом, что у вашего. Это сумма модификаторов из данных игры; у возрождений и уровня монстров их нет, поэтому пределы для них не показаны.",
  "See the price": "Узнать цену",
  "all levels": "все уровни",
  "asked ≈ {price}": "просят ≈ {price}",
  "from {price}": "от {price}",
  "1 listing": "1 лот",
  "{n} listings": "лотов: {n}",
  "no listing": "нет лотов",
  "trade site limit: wait {secs} s": "лимит сайта торговли: подождите {secs} с",
  "search failed: try again": "поиск не удался: повторить",
  "the trade site wants your login: Options → Price check": "сайт торговли требует вход: Настройки → Проверка цены",
  "gem level not read": "уровень камня не прочитан",
  "gem not recognised": "камень не распознан",
  "Show the price of ticked currencies (poe.ninja)":
    "Показывать цену отмеченной валюты (poe.ninja)",
  "Current league (softcore)": "Текущая лига (обычная)",
  "Current league: {league}": "Текущая лига: {league}",
  "Current league not known yet: waiting for poe.ninja. You can also choose a league in Options.":
    "Текущая лига пока неизвестна: ожидание poe.ninja. Лигу можно выбрать и в настройках.",
  "Refresh prices now": "Обновить цены сейчас",
  "Refreshing…": "Обновление…",
  "Follows the new league by itself when it starts.":
    "Сама переходит на новую лигу, когда та начинается.",
  "Shown in": "Показывать в",
  "Couldn't get the prices:": "Не удалось получить цены:",
  "Prices of {league}, updated at {time}. Refreshed every hour.":
    "Цены лиги {league}, обновлены в {time}. Обновляются каждый час.",
  "Price on poe.ninja ({league})": "Цена на poe.ninja ({league})",
  "DPS": "УВС",
  "Elemental": "Стихийный",
  "Weapon DPS": "УВС оружия",
  "Corrupted": "Осквернено",
  "Normal": "Обычный",
  "Prefixes": "Префиксы",
  "Suffixes": "Суффиксы",
  "Hide currencies": "Скрыть валюту",
  "Search on the trade site (opens your browser)": "Искать на торговом сайте (откроется браузер)",
  "Search on the trade site": "Искать на торговом сайте",
  "Best": "Лучше",
  "Worst": "Хуже",
  "Sell or buy with which currency?": "За какую валюту продавать или покупать?",
  "Price of one": "Цена за один",
  "Exact rate": "Точный курс",
  "Rounded": "Округлённо",
  "{n}× for 1 {unit}": "{n}× за 1 {unit}",
  "Same price": "Цена одинакова",
  "Only whole currency can be traded: best and worst go by the rounded prices. To sell, best pays you the most; to buy, best costs you the least.": "Обменивать можно только целые числа валюты: лучшее и худшее определяются по округлённым ценам. Для продажи лучше то, что приносит больше всего; для покупки — то, что обходится дешевле всего.",
  "The exact rates are almost the same: the difference comes mostly from rounding.": "Точные курсы почти одинаковы: разница в основном из-за округления.",
  "To sell": "Продать",
  "To buy": "Купить",
  "Too few trades": "Мало сделок",
  "Too few trades to say which currency is best.": "Слишком мало сделок, чтобы сказать, какая валюта лучше.",
  "Rates from poe.ninja. The game's exchange can differ.": "Курсы poe.ninja. Курс игровой биржи может отличаться.",
  "Which currency to sell or buy it with: the real rates of poe.ninja in Divine, Exalted and Chaos Orbs, and next to each the nearest whole number, since only whole currency can be traded (\"11× for 1 c\": 11 of the item for one Chaos Orb). Green and red go by the rounded prices, for one and for the stack you copied. To sell, green pays you the most and red the least; to buy, green costs you the least. No colour when the rounded prices are the same or when too little is traded. A price that rounding changes by more than 5% is shown but not compared (one Orb of Alchemy at 1.5 ex, rounded to 2): look at the stack, or copy a larger one.": "За какую валюту продавать или покупать: настоящие курсы poe.ninja в божественных сферах, сферах возвышения и хаоса, а рядом с каждым — ближайшее целое число, ведь обменивать можно только целые числа валюты («11× за 1 c»: 11 таких предметов за одну сферу хаоса). Зелёный и красный определяются по округлённым ценам, для одного предмета и для скопированной стопки. При продаже зелёный приносит больше всего, красный — меньше всего; при покупке зелёный обходится дешевле всего. Без цвета, если округлённые цены одинаковы или сделок слишком мало. Цена, которую округление меняет более чем на 5%, показана, но не сравнивается (одна сфера алхимии по 1.5 ex, округлено до 2): смотрите стопку или скопируйте побольше.",
  "Last 7 days": "Последние 7 дней",
  "Volume an hour": "Объём за час",
  "{n} sellers on the exchange": "{n} {n|продавец|продавца|продавцов} на бирже",
  "{pay} {currency} for {get}": "{pay} {currency} за {get}",
  "In stock": "В наличии",
  "Search again": "Искать снова",
  "A unique's lines ticked at first": "Какие строки уникального предмета отмечены сначала",
  "Same as the item: a corrupted unique is priced among corrupted copies, any other among uncorrupted ones, unidentified uniques included. You can change it in each price check. “Rows ticked at first” and “Base only” don't change it.": "Как у предмета: цена осквернённого уникального предмета ищется среди осквернённых экземпляров, остальных — среди неосквернённых, включая неопознанные. Это можно изменить при каждой проверке цены. «Какие строки отмечены сначала» и «Только основа» на это не влияют.",
  "A waystone is searched by its tier, exactly, and by what it shows: item rarity, pack size, monster rarity, monster effectiveness, waystone drop chance and revives (unless it has none). Its modifiers are in the list, unticked. To start with the tier only, or with the modifiers as on other items: Options → Price check. An unidentified waystone shows none of this: it is searched by its base, which gives its tier.": "Путевой камень ищется по точному уровню и по тому, что он показывает: редкость предметов, размер групп, редкость монстров, эффективность монстров, шанс выпадения путевого камня и возрождения (если они есть). Его свойства есть в списке, но не отмечены. Чтобы начинать только с уровня или со свойств, как у других предметов: «Настройки → Проверка цены». Неопознанный камень ничего этого не показывает: он ищется по основе, в которой указан уровень.",
  "Not ticked at first: a minimum of 0 leaves nothing out. For waystones without revives only, type 0 in the second box.": "Сначала не отмечено: минимум 0 ничего не исключает. Чтобы найти только камни без возрождений, введите 0 во второе поле.",
  "Waystones: ticked at first": "Путевые камни: что отмечено сначала",
  "Tier and all its stats (default)": "Уровень и все показатели (по умолчанию)",
  "Tier only": "Только уровень",
  "Its modifiers, as other items": "Его свойства, как у других предметов",
  "The stats are what the waystone shows: item rarity, pack size, monster rarity, monster effectiveness, waystone drop chance, revives. The tier is searched exactly, each stat from its value. What isn't ticked stays in the list. “Base only” unticks everything, the tier included.": "Показатели — это то, что показывает путевой камень: редкость предметов, размер групп, редкость монстров, эффективность монстров, шанс выпадения путевого камня, возрождения. Уровень ищется точно, каждый показатель — от его значения. Неотмеченное остаётся в списке. «Только основа» снимает все отметки, включая уровень.",
  "Any: corrupted or not": "Любые: осквернённые и нет",
  "Same as the item (default)": "Как у предмета (по умолчанию)",
  "Corrupted, for uniques, at first": "«Осквернено» у уникальных предметов сначала",
  "Granted skills": "Даруемые умения",
  "Stack of {n}": "Стопка: {n}",
  "The stack ({n})": "Вся стопка ({n})",
  "No poe.ninja price for this item yet.": "На poe.ninja пока нет цены этого предмета.",
  "Exchange on the trade site": "Обмен на торговом сайте",
  "at 20% quality": "при качестве 20%",
  "Show the item": "Показать предмет",
  "Item check": "Проверка предмета",
  "Hide the item": "Скрыть предмет",
  "ilvl {n}": "ур. {n}",
  "now {value}": "сейчас {value}",
  "Searched at 20% quality, as the trade site counts it. The item has less quality: {now} now.":
    "Поиск ведётся по качеству 20%, как считает торговый сайт. Качество предмета ниже: сейчас {now}.",
  "Rows ticked at first": "Какие строки отмечены сначала",
  "Tick all": "Отметить всё",
  "Untick all": "Снять все отметки",
  "New": "Новый",
  "Prices shown in the overlay": "Сколько цен показывать в оверлее",
  "The trade site limits searches: try again in {secs} s.":
    "Торговый сайт ограничивает поиск: повторите через {secs} с.",
  "Prices unavailable: {error}": "Цены недоступны: {error}",
  "Searching…": "Поиск…",
  "Minimum values": "Минимальные значения",
  "{percent}% of the item's": "{percent}% от предмета",
  "Changes every minimum at once, except values under 10, a waystone's tier, sockets, quality and those you set yourself. Press Search prices to apply.": "Меняет сразу все минимумы, кроме значений меньше 10, уровня путевого камня, гнёзд, качества и тех, что вы задали сами. Чтобы применить, нажмите «Найти цены».",
  "The results open at the right of the filters, and each side scrolls on its own. At the edge of the screen, with no other display after it, the window moves left just enough to show them, and goes back once they are closed. When the game is too narrow for both, in a pinned window, or with one column chosen in Options → Overlay, they stay under the filters and the view goes down to them.": "Результаты открываются справа от фильтров, и каждая сторона прокручивается отдельно. У края экрана, если дальше нет другого экрана, окно сдвигается влево ровно настолько, чтобы их было видно, и возвращается, когда они закрыты. Если игра слишком узкая для обеих колонок, в закреплённом окне или если в «Настройки → Оверлей» выбрана одна колонка, они остаются под фильтрами, и окно само прокручивается к ним.",
  "Drag Minimum values, under Similar and Exact, to lower or raise every minimum at once, from 50 to 100% of the item's values. Values under 10 and those you set yourself stay. It is for this item only: the next one starts from Options → Price check.": "Перетащите ползунок «Минимальные значения» под кнопками «Похожие» и «Точно», чтобы снизить или поднять сразу все минимумы: от 50 до 100% значений предмета. Значения меньше 10 и заданные вами не меняются. Это только для текущего предмета: следующий начнёт с настройки из «Настройки → Проверка цены».",
  "Search prices": "Найти цены",
  "Trade site": "Торговый сайт",
  "{n} results": "{n} {n|результат|результата|результатов}",
  "ticks changed: search again": "отметки изменены: повторите поиск",
  "Open on the trade site, to see the item or travel to the seller's hideout":
    "Открыть на торговом сайте, чтобы увидеть предмет или перейти в убежище продавца",
  "More": "Ещё",
  "Back to the mods": "Назад к свойствам",
  "Similar": "Похожие",
  "Exact": "Точно",
  "Base only": "Только основа",
  "The good tiers, values a bit lowered (Options → Price check)":
    "Хорошие тиры, значения немного снижены (Настройки → Проверка цены)",
  "Every modifier, at its exact value": "Все свойства с их точными значениями",
  "Nothing ticked: the base alone": "Ничего не отмечено: только основа",
  "Requires level": "Требуемый уровень",
  "or less": "или меньше",
  "Only items your character can use at the same level: for levelling gear.":
    "Только предметы, которые ваш персонаж может носить на том же уровне: для прокачки.",
  "Only {base}": "Только {base}",
  "Defences": "Защита",
  "Totals": "Суммы",
  "Implicit": "Собственное свойство",
  "Modifiers": "Свойства",
  "Counted in {totals}": "Учтено в сумме: {totals}",
  "Highest value searched": "Наибольшее значение в поиске",
  "Lowest value searched": "Наименьшее значение в поиске",
  "Not on the trade site:": "Нет на торговом сайте:",
  "Physical DPS": "Физический УВС",
  "Elemental DPS": "Стихийный УВС",
  "Total DPS": "Общий УВС",
  "Evasion Rating": "Уклонение",
  "Energy Shield": "Энергетический щит",
  "total maximum Life": "всего к максимуму здоровья",
  "total maximum Mana": "всего к максимуму маны",
  "total maximum Energy Shield": "всего к максимуму энергетического щита",
  "total Elemental Resistance": "всего к сопротивлению стихиям",
  "Cold Resistance": "Сопротивление холоду",
  "Chaos Resistance": "Сопротивление хаосу",
  "total to Chaos Resistance": "всего к сопротивлению хаосу",
  "Used by every check: the currency prices and the price check.":
    "Используется во всех проверках: цены валюты и проверка цены.",
  "Instant Buyout and In Person": "Мгновенный выкуп и личный обмен",
  "Instant Buyout": "Мгновенный выкуп",
  "In Person (Online in League)": "Личный обмен (онлайн в лиге)",
  "In Person (Online)": "Личный обмен (онлайн)",
  "Any": "Все",
  "Greater": "Большая",
  "Perfect": "Совершенная",
  "Options": "Настройки",
  "Back": "Назад",
  "Screen read": "Чтение экрана",
  "Experimental OCR: a line may be missed or misread":
    "Экспериментальное распознавание текста: строка может быть пропущена или прочитана неверно",
  "Help": "Справка",
  "The overlay": "Оверлей",
  "Copied": "Скопировано",
  "{n} pts": "{n} оч.",
  "per tier": "за тир",
  "Points of each tier, typed by hand": "Очки каждого тира, введённые вручную",
  "Good gear": "Хорошая вещь",
  "Compare with my gear": "Сравнить с моей экипировкой",
  "Compare this item with the one you saved as yours.":
    "Сравнить этот предмет с тем, который вы сохранили как свой.",
  "Save this item as the one you wear in this slot, to compare others with it.":
    "Сохранить этот предмет как надетый в этой ячейке, чтобы сравнивать с ним другие.",
  "Mine: {name}": "Мой: {name}",
  "Gains": "Прибавка",
  "Losses": "Потери",
  "Changes": "Изменения",
  "(was {value})": "(было {value})",
  "Changes show This item − Mine. Green is better, red is worse, and any other colour means LazyPoe2 can't tell. This is about one line at a time, not the whole item. No character DPS or recovery is inferred.": "«Изменения» показывают разницу «этот предмет − мой». Зелёный — лучше, красный — хуже, а любой другой цвет значит, что LazyPoe2 не может это определить. Оценивается каждая строка отдельно, а не весь предмет. УВС и восстановление персонажа не вычисляются.",
  "Fire is an elemental damage type.": "Огонь — вид урона от стихий.",
  "Cold is an elemental damage type.": "Холод — вид урона от стихий.",
  "Lightning is an elemental damage type.": "Молния — вид урона от стихий.",
  "Nothing to compare on these two items.": "У этих двух предметов нечего сравнивать.",
  "Gear score points of this tier": "Очки оценки экипировки за этот тир",
  "Ring 1": "Кольцо 1",
  "Ring 2": "Кольцо 2",
  "Ring 3": "Кольцо 3",
  "Open a listing's item with the eye, then “Compare with my item”: what you gain, lose or change by taking it instead of the item you copied. Nothing more is sent to the trade site.": "Откройте предмет лота кнопкой с глазом, затем «Сравнить с моим предметом»: что вы получите, потеряете или измените, взяв его вместо скопированного. Сайту торговли больше ничего не отправляется.",
  "In a comparison, with a listing or with your saved gear, a changed line is green when its value is better and red when it is worse. This follows the game's own tiers: less of a penalty is green too. It keeps its usual colour when LazyPoe2 can't be sure, as with the modifiers of waystones and those of tablets that make the map more dangerous.": "При сравнении с лотом или с сохранённой экипировкой изменённая строка зелёная, если её значение лучше, и красная, если хуже. Это следует уровням модификаторов самой игры: меньший штраф тоже зелёный. Строка сохраняет обычный цвет, когда LazyPoe2 не может быть уверен, например для модификаторов путевых камней и тех модификаторов плиток, которые делают карту опаснее.",
  "Compare with my item": "Сравнить с моим предметом",
  "Compare this listing with the item you copied: what you gain and lose by taking it.": "Сравнить этот лот со скопированным предметом: что вы получите и потеряете, взяв его.",
  "This listing": "Этот лот",
  "Your item: {name}": "Ваш предмет: {name}",
  "No difference between these two items.": "Между этими двумя предметами нет разницы.",
  "Not compared: lines of your item LazyPoe2 doesn't recognise. A gain above can be one of them.": "Не сравнивалось: строки вашего предмета, которые LazyPoe2 не распознаёт. Прибавка выше может быть одной из них.",
  "The difference is this listing − your item. Defences and DPS are those at 20% quality while the item can still be improved. Under Changes, green is better, red is worse, and any other colour means LazyPoe2 can't tell. This is about one line at a time: nothing here says which item is better for your character.": "Разница — это этот лот − ваш предмет. Защита и DPS указаны при качестве 20%, пока предмет ещё можно улучшить. В изменениях зелёный — лучше, красный — хуже, а любой другой цвет значит, что LazyPoe2 не может это определить. Оценивается каждая строка отдельно: здесь не говорится, какой предмет лучше для вашего персонажа.",
  "Critical Hit Chance": "Шанс критического удара",
  "Block Chance": "Шанс блока",
  "Compare with my gear ({slot})": "Сравнить с моей экипировкой ({slot})",
  "Replace my gear ({slot})": "Заменить мою экипировку ({slot})",
  "This is my gear ({slot})": "Это моя экипировка ({slot})",
  "Your gear is saved by hand: copy your own item in game, then click \"This is my gear\". LazyPoe2 never reads what your character wears: doing it automatically would break GGG's rules.":
    "Экипировка сохраняется вручную: скопируйте в игре свой предмет, затем нажмите «Это моя экипировка». LazyPoe2 никогда не считывает, что надето на персонаже: автоматически это делать запрещают правила GGG.",
  "No gear saved for this slot yet: copy your own item in game, then click \"This is my gear\".":
    "Для этой ячейки экипировка ещё не сохранена: скопируйте в игре свой предмет, затем нажмите «Это моя экипировка».",
  "Unique modifiers": "Уникальные свойства",
  "Gear score verdict": "Вердикт оценки экипировки",
  "Gear score: points of the best tier (T1), 100 when empty. Each lower tier gets 10% of them less.":
    "Оценка экипировки: очки лучшего тира (T1), 100, если поле пустое. Каждый следующий тир даёт на 10% от них меньше.",
  "Saved as my gear ({slot})": "Сохранено как моя экипировка ({slot})",
  "Item types left out": "Исключённые типы предметов",
  "Set {n} · main hand": "Набор {n} · основная рука",
  "Set {n} · off hand": "Набор {n} · вторая рука",
  "This is my gear…": "Это моя экипировка…",
  "Where do you wear it?": "Куда вы это надеваете?",
  "replaces {name}": "заменит {name}",
  "Save this item as the one you wear in a slot, to compare others with it.":
    "Сохранить этот предмет как надетый в ячейке, чтобы сравнивать с ним другие.",
  "Weapon sets:": "Наборы оружия:",
  "Open the setting": "Открыть настройку",
  "Coins (Prospero's Coin)": "Монеты (Монета Просперо)",
  "Total: {price}": "Итого: {price}",
  "This text is not a Path of Exile 2 item.": "Этот текст — не предмет из Path of Exile 2.",
  "Parse": "Разобрать",
  "Support LazyPoe2": "Поддержать LazyPoe2",
  "Close": "Закрыть",
  "Cancel": "Отмена",
  "Change": "Изменить",
  "After": "После",
  "Language": "Язык",
  "Overlay": "Оверлей",
  "Possible mods (Can roll…)": "Возможные свойства («Может выпасть…»)",
  "Vaal Orb enchantments": "Зачарования сферы ваал",
  "The possible mods are hidden in the overlay (⚙ Options → Overlay).":
    "Возможные свойства скрыты в оверлее (⚙ Настройки → Оверлей).",
  "Experimental": "Экспериментально",
  "Chance when one modifier is added (experimental, from poe2db's weights).":
    "Шанс при добавлении одного свойства (экспериментально, по весам poe2db).",
  "Unidentified": "Неопознано",
  "Unidentified (Tier {tier})": "Неопознано (ранг {tier})",
  "Unidentified: its modifiers stay hidden until you identify it, so the free slots below aren't real.":
    "Неопознано: свойства скрыты, пока вы не опознаете предмет, поэтому свободные места ниже не настоящие.",
  "Side with room: chance with an Exalted Orb. Full side: chance with a Chaos Orb (it removes a mod first).":
    "Если место есть — шанс от сферы возвышения. Если места нет — шанс от сферы хаоса (она сначала удаляет свойство).",
  "LazyPoe2 is free. If it helps you, a small donation of any amount keeps it going.":
    "LazyPoe2 бесплатен. Если он вам помогает, небольшое пожертвование на любую сумму поможет ему развиваться.",
  "Ticked currencies:": "Отмеченная валюта:",
  "Prices": "Цены",
  "League": "Лига",
  "None of your ticked currencies can be used on this item.":
    "Ни одну из отмеченных валют нельзя применить к этому предмету.",
  "Chance to be fractured: {chance}": "Шанс раскалывания: {chance}",
  "Chance when each picked currency adds one modifier (experimental, from poe2db's weights).":
    "Шанс, когда каждая выбранная валюта добавляет одно свойство (экспериментально, по весам poe2db).",
  "Approximate: some of these weights are from before the last game patch. Where GGG's notes give the change, it is applied.":
    "Приблизительно: часть этих весов — до последнего обновления игры. Если в заметках GGG есть изменение, оно учтено.",
  "Some modifiers have no known weight (?): the other chances are a little too high.":
    "У некоторых свойств вес неизвестен (?): остальные шансы немного завышены.",
  "Tier odds within this mod:": "Шансы тиров у этого свойства:",
  "Physical": "Физический",
  "Chaos": "Хаос",
  "Physical at 20% quality: {dps}": "Физический при качестве 20%: {dps}",
  "Damage per second of the weapon alone, from the damage and attack speed shown in game (quality and the weapon's own mods included).":
    "Урон в секунду только от оружия, по урону и скорости атаки, показанным в игре (с учётом качества и собственных свойств оружия).",
  "poe2db has no weights for this item class: estimated from the same mods on other items.":
    "У poe2db нет весов для этого класса предметов: оценка по тем же свойствам на других предметах.",
  "Recording a problem": "Запись проблемы",
  "Base: {base} · ": "Основа: {base} · ",
  "Magic": "Волшебный",
  "Rare": "Редкий",
  "Unique": "Уникальный",
  "Simple copy: affix types and tiers are missing.": "Простая копия: нет типов и тиров аффиксов.",
  "Unknown base type: possible mods unavailable.":
    "Неизвестная основа: возможные свойства недоступны.",
  "Omens:": "Предзнаменования:",
  "Use: {bone}": "Используйте: {bone}",
  "{n} free": "свободно: {n}",
  "full": "заполнено",
  "Picked currencies can add": "Выбранная валюта может добавить",
  "Can roll": "Может выпасть",
  "Can roll after an upgrade (Transmutation or Alchemy Orb)":
    "Может выпасть после улучшения (сфера превращения или алхимии)",
  "Can roll after removing a mod (Orb of Annulment)":
    "Может выпасть после удаления свойства (сфера отмены)",
  "Can roll after an upgrade (Regal Orb)": "Может выпасть после улучшения (сфера царей)",
  "Can roll by replacing a mod (Chaos Orb)": "Может выпасть взамен другого свойства (сфера хаоса)",
  "Vaal Orb: corruption enchantments": "Сфера ваал: зачарования от осквернения",
  "One of these can be added ({n}):": "Может быть добавлено одно из них ({n}):",
  "special": "особое",
  "prefix": "префикс",
  "suffix": "суффикс",
  "Values shown: best tier this item level ({level}) can roll. Hover a line to see every tier.":
    "Показан лучший тир, возможный при этом уровне предмета ({level}). Наведите курсор на строку, чтобы увидеть все тиры.",
  "Data: {source} {version}.": "Данные: {source} {version}.",
  "◀ this item": "◀ этот предмет",
  "(needs item level {level})": "(нужен уровень предмета {level})",
  "All tiers (this item: level {level})": "Все тиры (этот предмет: уровень {level})",
  "{n} bases of this type (base values, before quality and mods)":
    "{n} {n|основа|основы|основ} этого типа (базовые значения, без качества и свойств)",
  "Abyssal modifier ({lord}): only from desecration":
    "Свойство Бездны ({lord}): только от очернения",
  "Abyssal modifier: only from desecration": "Свойство Бездны: только от очернения",
  "Can be added by:": "Могут добавить:",
  "can't add (no tier of level {level}+)": "не может добавить (нет тира уровня {level}+)",
  "can't add (not in its pool)": "не может добавить (нет в её наборе)",
  "Currencies: see what each one can add": "Валюта: что может добавить каждая",
  "Price check": "Проверка цены",
  "Runes": "Руны",
  "Price": "Цена",
  "the item's": "как у предмета",
  "from": "от",
  "to": "до",
  "Pin": "Закрепить",
  "None": "Нет",
  "Remove": "Убрать",
  "Save": "Сохранить",
  "Read on screen": "Прочитано с экрана",
  "1 good modifier": "1 хорошее свойство",
  "{n} good modifiers": "{n} {n|хорошее свойство|хороших свойства|хороших свойств}",
  "1 fair": "1 среднее",
  "{n} fair": "{n} {n|среднее|средних|средних}",
  "1 low tier": "1 низкий тир",
  "{n} low tiers": "{n} {n|низкий тир|низких тира|низких тиров}",
  "Every item": "Все предметы",
  "Your rule: {rule}. Click to change it.": "Ваше правило: {rule}. Нажмите, чтобы изменить.",
  "Click to mark which tiers of this modifier are wanted, fair or too low for your build.":
    "Нажмите, чтобы отметить, какие тиры этого свойства нужны вашему билду, какие средние, а какие слишком низкие.",
  "Red: tiers too low for this build": "Красный: тиры слишком низкие для этого билда",
  "Orange: fair tiers": "Оранжевый: средние тиры",
  "{n} too low": "слишком низких: {n}",
  "implicit": "собственное",
  "Implicits": "Собственные свойства",
  "Prefixes and suffixes": "Префиксы и суффиксы",
  "any value": "любое значение",
  "pts": "очк.",
  "higher is better": "чем больше, тем лучше",
  "lower is better": "чем меньше, тем лучше",
  "Can roll {from} to {to} here": "Здесь может быть от {from} до {to}",
  "Red: values too low for this build": "Красный: значения, слишком слабые для этого билда",
  "Orange: fair values": "Оранжевый: средние значения",
  "Green: the values you want": "Зелёный: нужные вам значения",
  "From this value (empty: no lower limit)": "От этого значения (пусто: без нижней границы)",
  "To this value (empty: no upper limit)": "До этого значения (пусто: без верхней границы)",
  "Gear score: points of these values. Empty: those of any value.": "Оценка экипировки: очки за эти значения. Пусто: очки за любое значение.",
  "Gear score: points of this implicit, whatever its value. None when empty.": "Оценка экипировки: очки за это собственное свойство при любом значении. Пусто: без очков.",
  "Gear score points of this implicit": "Очки оценки экипировки за это собственное свойство",
  "Click to mark which values of this implicit are wanted, fair or too low for your build, and to give it gear score points.": "Нажмите, чтобы отметить, какие значения этого собственного свойства нужны вашему билду, какие средние, а какие слишком низкие, и дать ему очки оценки.",
  "Marked by their value: from, to (an empty box has no limit), and the points of these values. \"any value\" gives the same points whatever the value. An implicit has no points until you type some.": "Отмечаются по значению: от, до (пустое поле — без границы) и очки за эти значения. «любое значение» даёт одинаковые очки при любом значении. У собственного свойства нет очков, пока вы их не введёте.",
  "Implicits: click one on an item in the overlay to mark it, its rule is then listed here.": "Собственные свойства: щёлкните такое свойство на предмете в оверлее, чтобы отметить его, и его правило появится здесь.",
  "Remove this rule": "Удалить это правило",
  "Implicits too: click one to mark it. It has no tier, so its marks go by its value (13 and up ★ good, for example), or are one colour whatever the value. It has no gear score points until you type some; they are added to the score and to the potential, but an implicit never fills a slot nor counts in the average.": "Собственные свойства тоже: щёлкните, чтобы отметить. У них нет тира, поэтому метки зависят от значения (например, 13 и выше ★ хорошо) или дают один цвет при любом значении. Очков оценки у них нет, пока вы их не введёте; они добавляются к оценке и к потенциалу, но собственное свойство никогда не занимает место и не входит в среднее.",
  "Green: the tiers you want": "Зелёный: нужные вам тиры",
  "From tier": "От тира",
  "This isn't a LazyPoe2 settings file.": "Это не файл настроек LazyPoe2.",
  "This file can't be read.": "Этот файл не удаётся прочитать.",
  "This file's settings can't be read.": "Настройки из этого файла не удаётся прочитать.",
  "This file holds no settings.": "В этом файле нет настроек.",
  "Setting a mark here switches the item check to \"Global, with exceptions by item type\" (Options → Item check).":
    "Если поставить отметку здесь, проверка предметов перейдёт в режим «Общие, с исключениями по типу предмета» (Настройки → Проверка предметов).",
  "Where this rule applies: every item, or only this item type.":
    "Где действует это правило: для всех предметов или только для этого типа.",
  "all": "все",
  "all tiers": "все тиры",
  "To tier": "До тира",
  "Only {type}": "Только {type}",
  "Global": "Общие",
  "Global, with exceptions by item type": "Общие, с исключениями по типу предмета",
  "Map check": "Проверка карты",
  "Crafting": "Крафт",
  "Profile": "Профиль",
  "Copy": "Копировать",
  "Dangerous": "Опасно",
  "Wanted": "Нужно",
  "Tablets": "Плитки",
  "1 dangerous modifier": "1 опасное свойство",
  "{n} dangerous modifiers": "{n} {n|опасное свойство|опасных свойства|опасных свойств}",
  "No dangerous modifier": "Опасных свойств нет",
  "1 wanted modifier": "1 нужное свойство",
  "{n} wanted modifiers": "{n} {n|нужное свойство|нужных свойства|нужных свойств}",
  "Dangerous for this profile. Click: brick.": "Опасно для этого профиля. Щелчок: непроходимо.",
  "Brick for this profile: can't run it. Click: wanted.":
    "Непроходимо для этого профиля. Щелчок: нужно.",
  "Don't run this map": "Не запускайте эту карту",
  "1 brick modifier": "1 непроходимое свойство",
  "{n} brick modifiers": "{n} {n|непроходимое свойство|непроходимых свойства|непроходимых свойств}",
  "Wanted for this profile. Click: no mark.": "Нужно для этого профиля. Щелчок: без отметки.",
  "Click: dangerous.": "Щелчок: опасно.",
  "No modifier: copy it with the mod check shortcut (advanced copy) to see them.":
    "Свойств нет: скопируйте предмет клавишей проверки свойств (расширенная копия), чтобы увидеть их.",
  "Click a modifier to mark it dangerous for your build, again for brick (can't run it), again for wanted, again to clear it. Your marks are kept for every waystone.":
    "Щёлкните свойство, чтобы отметить его опасным для вашего билда, ещё раз — непроходимым, ещё раз — нужным, ещё раз — снять отметку. Отметки сохраняются для всех путевых камней.",
  "Modifiers of: {item}": "Свойства предмета: {item}",
  "Each of these modifiers has a single range, no tiers. The percentage is where the value falls in it.": "У каждого из этих свойств один диапазон, без тиров. Процент показывает место значения в диапазоне.",
  "fixed value": "постоянное значение",
  "The value couldn't be read.": "Значение не удалось прочитать.",
  "The value read is out of this range: it may be misread.": "Прочитанное значение вне этого диапазона: возможно, оно прочитано неверно.",
  "All the possible modifiers of {item} ({n})": "Все возможные свойства: {item} ({n})",
  "Hide the possible modifiers of {item}": "Скрыть возможные свойства: {item}",
  "Pin this window (at the top) to keep the list on screen while you play.": "Закрепите это окно (вверху), чтобы список оставался на экране во время игры.",
  "not offered: weight 0 in the game's data": "не предлагается: вес 0 в данных игры",
  "Heart of the Well, at the Well of Souls: a window shows where each value falls in its range, as its modifiers have no tiers. Its button opens the whole list, prefixes and suffixes; pin the window to keep it while you play. Press {key} again to update the options.": "Сердце Колодца у Колодца душ: окно показывает место каждого значения в его диапазоне, потому что у свойств этого предмета нет тиров. Кнопка открывает полный список, префиксы и суффиксы; закрепите окно, чтобы оно оставалось во время игры. Нажмите {key} ещё раз, чтобы обновить варианты.",
  "Tiers for: {item}": "Тиры для: {item}",
  "Tiers": "Тиры",
  "Item not recognised. Hover it and press {check}, then press {read} again.":
    "Предмет не распознан. Наведите на него курсор и нажмите {check}, затем снова {read}.",
  "Item not recognised. Set a Mod check key in Options → Shortcuts, then use it on the item.":
    "Предмет не распознан. Назначьте клавишу проверки свойств в «Настройки → Горячие клавиши» и нажмите её на предмете.",
  "The tier depends on the item.": "Тир зависит от предмета.",
  "roll {pct}": "значение {pct}",
  "The value read fits no tier: it may be misread.":
    "Прочитанное значение не подходит ни к одному тиру: возможно, оно прочитано неверно.",
  "needs item level {n}": "нужен уровень предмета {n}",
  "No modifier of this item recognised on screen ({n} lines read).":
    "На экране не распознано ни одного свойства этого предмета (прочитано строк: {n}).",
  "Back to the item": "Назад к предмету",
  "Show the text read": "Показать прочитанный текст",
  "Hide the text read": "Скрыть прочитанный текст",
  "Fractured: no currency can remove or change this modifier.":
    "Расколотое: никакая валюта не может удалить или изменить это свойство.",
  "Fractured": "Расколото",
  "max": "макс.",
  "Tier": "Тир",
  "Price check: tick what to search on the trade site":
    "Проверка цены: отметьте, что искать на торговом сайте",
  "Weapon": "Оружие",
  "Fire DPS": "УВС от огня",
  "Cold DPS": "УВС от холода",
  "Lightning DPS": "УВС от молнии",
  "Armour": "Броня",
  "Fire Resistance": "Сопротивление огню",
  "Lightning Resistance": "Сопротивление молнии",
  "total to Fire Resistance": "всего к сопротивлению огню",
  "total to Cold Resistance": "всего к сопротивлению холоду",
  "total to Lightning Resistance": "всего к сопротивлению молнии",
  "total to Strength": "всего к силе",
  "total to Dexterity": "всего к ловкости",
  "total to Intelligence": "всего к интеллекту",
  "copy": "копировать",
  "cut": "вырезать",
  "From": "От",
  "Unpin (close automatically again)": "Открепить (снова закрывать автоматически)",
  "Pin: keep this window open": "Закрепить: не закрывать это окно",
  "Only modifiers of level {level} or more": "Только свойства уровня {level} и выше",
  "Only on items of level {level} or less": "Только на предметах уровня {level} и ниже",
  "Total unavailable: one or more prices are missing.":
    "Итог недоступен: не хватает одной или нескольких цен.",
  "Guaranteed modifiers ({n})": "Гарантированные свойства ({n})",
  "The item already has a Crafted modifier. An item can only have one at a time, so the game refuses.":
    "На предмете уже есть ремесленное свойство. Оно может быть только одно, поэтому игра откажет.",
  "The item already has as many Crafted modifiers as it can have, even with the additional one its rune allows.":
    "На предмете уже столько ремесленных свойств, сколько возможно, даже с дополнительным, которое разрешает его руна.",
  "The rune that allowed one more Crafted modifier is gone. What the game does with the extra modifier isn't established: it is kept here.":
    "Руны, разрешавшей ещё одно ремесленное свойство, больше нет. Что игра делает с лишним свойством, не установлено: здесь оно сохранено.",
  "Improves the quality of a martial weapon": "Повышает качество боевого оружия",
  "Improves the quality of an armour": "Повышает качество доспеха",
  "Improves the quality of a wand, staff or sceptre":
    "Повышает качество жезла, посоха или скипетра",
  "Improves the quality of a flask": "Повышает качество флакона",
  "Quality currency cannot raise this item above 20% quality.":
    "Валюта качества не может поднять качество этого предмета выше 20%.",
  "Improves quality up to 20%.": "Повышает качество до 20%.",
  "The amount per use depends on the item level; it does not add or remove affixes.":
    "Прирост за одно применение зависит от уровня предмета; аффиксы не добавляются и не удаляются.",
  "Replaces a random modifier on a Rare item with a guaranteed modifier":
    "Заменяет случайное свойство редкого предмета гарантированным",
  "Replaces a random modifier on a Rare basic jewel with a guaranteed Crafted modifier":
    "Заменяет случайное свойство редкого обычного самоцвета гарантированным ремесленным",
  "This currency can't be used on this item.": "Эту валюту нельзя применить к этому предмету.",
  "Your Unrevealed Desecrated prefix becomes one of these at the Well of Souls: you pick one of the options offered.":
    "Ваш нераскрытый очернённый префикс станет одним из этих у Колодца душ: вы выбираете один из предложенных вариантов.",
  "Your Unrevealed Desecrated suffix becomes one of these at the Well of Souls: you pick one of the options offered.":
    "Ваш нераскрытый очернённый суффикс станет одним из этих у Колодца душ: вы выбираете один из предложенных вариантов.",
  "Gnawed": "Обглоданная",
  "Preserved": "Сохранившаяся",
  "Ancient": "Древняя",
  "Essences": "Сущности",
  "Abyssal bones (Desecration)": "Кости Бездны (очернение)",
  "Upgrades a Normal item to a Magic item with 1 modifier":
    "Улучшает обычный предмет до волшебного с 1 свойством",
  "Augments a Magic item with a new random modifier":
    "Добавляет волшебному предмету новое случайное свойство",
  "Upgrades a Magic item to a Rare item, adding 1 modifier":
    "Улучшает волшебный предмет до редкого, добавляя 1 свойство",
  "Upgrades a Normal item to a Rare item with 4 modifiers":
    "Улучшает обычный предмет до редкого с 4 свойствами",
  "Augments a Rare item with a new random modifier":
    "Добавляет редкому предмету новое случайное свойство",
  "Removes a random modifier and augments a Rare item with a new random modifier":
    "Удаляет случайное свойство и добавляет редкому предмету новое случайное свойство",
  "Randomises the numeric values of modifiers on an item":
    "Случайно меняет числовые значения свойств предмета",
  "Removes a random modifier from an item": "Удаляет случайное свойство предмета",
  "Fractures a random modifier on a Rare item with at least 4 modifiers, locking it in place":
    "Раскалывает случайное свойство редкого предмета, у которого не менее 4 свойств, и закрепляет его",
  "Modifies an item unpredictably and Corrupts it":
    "Непредсказуемо изменяет предмет и оскверняет его",
  "Unpredictably either upgrades a Normal item to Unique rarity or destroys it":
    "Непредсказуемо либо улучшает обычный предмет до уникального, либо уничтожает его",
  "Magic to Rare with a guaranteed modifier, or Perfect/Corrupted: replace a modifier on a Rare":
    "Из волшебного в редкий с гарантированным свойством; совершенные и осквернённые: заменяют свойство редкого предмета",
  "Adds an Unrevealed Desecrated modifier to a Rare item, revealed at the Well of Souls":
    "Добавляет редкому предмету нераскрытое очернённое свойство, которое раскрывается у Колодца душ",
  "Corrupted items can't be modified.": "Осквернённые предметы нельзя изменить.",
  "Sanctified items can't be modified.": "Освящённые предметы нельзя изменить.",
  "Mirrored items can't be modified.": "Отражённые предметы нельзя изменить.",
  "Unknown base type.": "Неизвестная основа.",
  "No modifier to reroll.": "Нет свойств, значения которых можно изменить.",
  "Rerolls only the values of the implicit modifiers.":
    "Меняет значения только собственных свойств.",
  "Sanctifies the item: its modifier values are rerolled and then can't be changed again.":
    "Освящает предмет: значения его свойств выбираются заново, после чего их уже нельзя изменить.",
  "Rerolls the value of every modifier within its tier range (the range in brackets), except Fractured ones: their values don't change. Tiers don't change.":
    "Заново выбирает значение каждого свойства в пределах его тира (диапазон в скобках), кроме расколотых: их значения не меняются. Тиры не меняются.",
  "Rerolls the value of every modifier within its tier range (the range in brackets). Tiers don't change.":
    "Заново выбирает значение каждого свойства в пределах его тира (диапазон в скобках). Тиры не меняются.",
  "Needs a Magic or Rare item.": "Нужен волшебный или редкий предмет.",
  "Needs a Magic item.": "Нужен волшебный предмет.",
  "Needs a Rare item.": "Нужен редкий предмет.",
  "Needs a Normal item.": "Нужен обычный предмет.",
  "Needs a Normal or Magic item.": "Нужен обычный или волшебный предмет.",
  "Can be removed by: {currencies}": "Могут удалить: {currencies}",
  "Removes a random eligible non-Fractured modifier.":
    "Удаляет случайное подходящее нерасколотое свойство.",
  "Exact outcome probabilities are not available.": "Точные вероятности результатов недоступны.",
  "No Desecrated {side} to remove.": "Нет очернённых свойств для удаления ({side}).",
  "Every {side} is Fractured: none can be removed.":
    "Все такие свойства ({side}) расколоты: удалить нельзя ни одно.",
  "Every modifier is Fractured: none can be removed.":
    "Все свойства расколоты: удалить нельзя ни одно.",
  "No implicit modifier with a value to reroll.":
    "Нет собственного свойства, значение которого можно изменить.",
  "This omen acts when a bone is used: it does nothing for a modifier that is only left to reveal.":
    "Это предзнаменование срабатывает при использовании кости: на свойство, которое осталось только раскрыть, оно не действует.",
  "This item has no catalyst quality to consume.":
    "У этого предмета нет качества от катализатора, которое можно израсходовать.",
  "This omen only takes effect on a Rare item.":
    "Это предзнаменование действует только на редкий предмет.",
  "This omen only acts on a Perfect or Corrupted Essence, or an Alloy.":
    "Это предзнаменование действует только на совершенную или осквернённую сущность либо на сплав.",
  "Removes a modifier. Removing some of them may leave no room for the guaranteed one: the chances in this case aren't established, so none is shown.":
    "Удаляет свойство. После удаления некоторых из них может не остаться места для гарантированного: шансы в этом случае не установлены, поэтому не показаны.",
  "The prefixes are full: the new modifier replaces one of them. How the game picks it isn't established, so no chance is shown.":
    "Префиксы заполнены: новое свойство заменяет один из них. Как игра его выбирает, не установлено, поэтому шанс не показан.",
  "The suffixes are full: the new modifier replaces one of them. How the game picks it isn't established, so no chance is shown.":
    "Суффиксы заполнены: новое свойство заменяет один из них. Как игра его выбирает, не установлено, поэтому шанс не показан.",
  "The item is full: removes a modifier first. Removing some of them leaves no room for the new one: the chances in this case aren't established, so none is shown.":
    "Предмет заполнен: сначала удаляется свойство. После удаления некоторых из них не остаётся места для нового: шансы в этом случае не установлены, поэтому не показаны.",
  "Your {n} Unrevealed modifiers are revealed one by one at the Well of Souls: for each, you pick one of the options offered on its side.":
    "Нераскрытых свойств: {n}. Они раскрываются по одному у Колодца душ: для каждого вы выбираете один из вариантов, предложенных на его стороне.",
  "Click the hidden modifier to reveal": "Щёлкните скрытое свойство, которое нужно раскрыть",
  "To be revealed": "Предстоит раскрыть",
  "The item now has more prefixes or suffixes than it can hold. What the game does then isn't known: the chain stops here.":
    "Теперь на предмете больше префиксов или суффиксов, чем он может вместить. Что тогда делает игра, неизвестно: цепочка останавливается здесь.",
  "Enchantments": "Зачарования",
  "State of the items searched": "Состояние искомых предметов",
  "With or without": "С ним или без",
  "Corrupted, Mirrored, Sanctified and Fractured items may sell at other prices: choose Yes or No to filter them. Each starts on “With or without”, except Corrupted for a unique (Options → Price check).":
    "Осквернённые, отражённые, освящённые и расколотые предметы могут продаваться по другим ценам: выберите «Да» или «Нет», чтобы отфильтровать их. Сначала везде стоит «С ним или без», кроме «Осквернено» у уникального предмета («Настройки → Проверка цены»).",
  "“Corrupted” is on “Yes”: uncorrupted items were left out. Choose “With or without” in its list, then press Search prices.": "«Осквернено»: «Да», поэтому неосквернённые предметы исключены. Выберите в его списке «С ним или без», затем нажмите «Найти цены».",
  "“Corrupted” is on “No”: corrupted items were left out. Choose “With or without” in its list, then press Search prices.": "«Осквернено»: «Нет», поэтому осквернённые предметы исключены. Выберите в его списке «С ним или без», затем нажмите «Найти цены».",
  "Set by default: only corrupted copies are searched, like your item. Choose “With or without” to see all. To change this default: Options → Price check.": "Выбрано по умолчанию: ищутся только осквернённые экземпляры, как ваш предмет. Чтобы увидеть все, выберите «С ним или без». Изменить это: «Настройки → Проверка цены».",
  "Set by default: only uncorrupted copies are searched, like your item. Choose “With or without” to see all. To change this default: Options → Price check.": "Выбрано по умолчанию: ищутся только неосквернённые экземпляры, как ваш предмет. Чтобы увидеть все, выберите «С ним или без». Изменить это: «Настройки → Проверка цены».",
  "Corrupted, Mirrored, Sanctified, Fractured: choose Yes or No in the lists to keep only these items, or leave them out. They start on “With or without”, except Corrupted for a unique, unidentified or not: a corrupted one is searched among corrupted copies, any other among uncorrupted ones, and a note says so. Your choice stays until you price another item. To start uniques on “With or without” too: Options → Price check.":
    "Осквернено, отражено, освящено, расколото: выберите «Да» или «Нет» в списках, чтобы оставить только такие предметы или убрать их. Сначала стоит «С ним или без», кроме «Осквернено» у уникального предмета, опознанного или нет: осквернённый ищется среди осквернённых экземпляров, остальные — среди неосквернённых, и об этом говорит примечание. Ваш выбор остаётся, пока вы не проверите цену другого предмета. Чтобы и уникальные начинали с «С ним или без»: «Настройки → Проверка цены».",
  "Enchantments and instilled passive skills have their own rows, unticked at first: tick one to search for it.":
    "У зачарований, в том числе пассивными умениями, свои строки, сначала не отмеченные: отметьте строку, чтобы искать по ней.",
  "Two opposite omens can't be active together: the last one clicked stays. An omen that would do nothing on the item is greyed out, says why and isn't counted in the cost.":
    "Два противоположных предзнаменования не могут быть активны вместе: остаётся то, которое выбрано последним. Предзнаменование, которое ничего не сделает с предметом, затемнено, объясняет причину и не учитывается в стоимости.",
  "No Desecrated modifier to remove.": "Нет очернённого свойства для удаления.",
  "Desecrated modifiers": "Очернённые свойства",
  "Then adds the guaranteed modifier.": "Затем добавляет гарантированное свойство.",
  "Removes all your modifiers: the item gets 4 new random ones.":
    "Удаляет все ваши свойства: предмет получает 4 новых случайных.",
  "Removes your lowest level modifier (level {n}, Omen of Whittling).":
    "Удаляет свойство самого низкого уровня (уровень {n}, Предзнаменование оттачивания).",
  "Removes your lowest level modifier (Omen of Whittling): one of these {n} at random ({chance} each).":
    "Удаляет свойство самого низкого уровня (Предзнаменование оттачивания): одно из {n} случайным образом ({chance} каждое).",
  "Removes the lowest level modifier (Omen of Whittling): levels unknown here.":
    "Удаляет свойство самого низкого уровня (Предзнаменование оттачивания): здесь уровни неизвестны.",
  "The removed modifier's family can come back too.":
    "Семейство удалённого свойства тоже может вернуться.",
  "No {side} modifier to remove.": "Нет свойств для удаления ({side}).",
  "No modifier to remove.": "Нет свойств для удаления.",
  "Removes two of your {n} {what} at random.": "Удаляет два случайных из {n} ({what}).",
  "The item is full: removes one of your {n} modifiers at random first ({chance} each).":
    "Предмет заполнен: сначала удаляется одно случайное свойство из {n} ({chance} каждое).",
  "Removes one of your {n} {what} at random ({chance} each).":
    "Удаляет одно случайное из {n} ({what}), {chance} каждое.",
  "modifiers": "свойства",
  "prefix modifiers": "префиксы",
  "suffix modifiers": "суффиксы",
  "Already fractured.": "Уже расколото.",
  "Needs at least 4 modifiers that can be fractured (this item has {n}; Desecrated ones don't count).":
    "Нужно не менее 4 свойств, которые можно расколоть (у этого предмета {n}; очернённые не считаются).",
  "Fractures one of your {n} modifiers at random ({chance} each).":
    "Раскалывает одно случайное свойство из {n} ({chance} каждое).",
  "Corrupts the item and always changes it (Omen of Corruption), then it can't be modified again.":
    "Оскверняет предмет и всегда изменяет его (Предзнаменование осквернения), после чего его уже нельзя изменить.",
  "Corrupts the item: unpredictable, it may change it for better or worse, then it can't be modified again.":
    "Оскверняет предмет: результат непредсказуем, предмет может стать лучше или хуже, после чего его уже нельзя изменить.",
  "Turns the item into a random Unique of the same item class.":
    "Превращает предмет в случайный уникальный того же класса.",
  "Turns the item into a Unique of this base; the item is not destroyed.":
    "Превращает предмет в уникальный на этой основе; предмет не уничтожается.",
  "Turns the item into a Unique of this base, or destroys it.":
    "Превращает предмет в уникальный на этой основе или уничтожает его.",
  "Flasks, charms and tablets can't be made Rare.":
    "Флаконы, обереги и плитки нельзя сделать редкими.",
  "No essence applies to this item.": "Ни одна сущность не подходит к этому предмету.",
  "No Perfect or Corrupted essence applies to this item.":
    "Ни одна совершенная или осквернённая сущность не подходит к этому предмету.",
  "Turns the item Rare and adds the guaranteed modifier.":
    "Делает предмет редким и добавляет гарантированное свойство.",
  "a prefix": "префикс",
  "a suffix": "суффикс",
  "a modifier": "свойство",
  "Items with a Desecrated modifier can't be desecrated again.":
    "Предметы с очернённым свойством нельзя очернить снова.",
  "This item can't be desecrated.": "Этот предмет нельзя очернить.",
  "Only the Preserved {bone} exists for this item.":
    "Для этого предмета существует только сохранившаяся кость: {bone}.",
  "Reforging (Forgemarks, Bloodvials)": "Перековка (кузнечные метки, сосуды крови)",
  "Marks modifiers of your choice: the Reforging Bench turns the marks into new Fractured modifiers":
    "Помечает выбранные вами свойства: верстак для перековки превращает метки в новые расколотые свойства",
  "Forgemark": "Кузнечная метка",
  "Upgrading": "Улучшающая",
  "Bloodmark": "Кровавая метка",
  "Upgrades the marked modifier by one tier instead of replacing it":
    "Повышает помеченное свойство на один тир вместо замены",
  "Replaces a suffix with an exclusive Bloodforged modifier (one per item)":
    "Заменяет суффикс эксклюзивным кровавым свойством (одно на предмет)",
  "Reforging materials can't be used on this item.":
    "Материалы для перековки нельзя применить к этому предмету.",
  "No such material for this item.": "Для этого предмета нет такого материала.",
  "Items with a Fractured modifier can't be marked.":
    "Предметы с расколотым свойством нельзя пометить.",
  "Reforge the item at the Reforging Bench to reveal the marks.":
    "Перекуйте предмет на верстаке для перековки, чтобы раскрыть метки.",
  "No modifier to mark.": "Нет свойств, которые можно пометить.",
  "Mark a modifier of your choice: reforging upgrades it by one tier instead of replacing it.":
    "Пометьте свойство на свой выбор: перековка повысит его на один тир вместо замены.",
  "No suffix to mark.": "Нет суффиксов, которые можно пометить.",
  "Bloodforged modifiers need an item of level 65 or more.":
    "Для кровавых свойств нужен предмет уровня 65 или выше.",
  "No Bloodforged modifier can roll on this item.":
    "На этом предмете не может появиться ни одно кровавое свойство.",
  "Only one Bloodmark per item.": "Только одна кровавая метка на предмет.",
  "Reforging turns it into one of these Bloodforged modifiers, Fractured.":
    "Перековка превращает его в одно из этих кровавых свойств, расколотое.",
  "Both Bloodvials work on amulets: whether each has its own list isn't confirmed, so this is every Bloodforged modifier for amulets.":
    "На амулеты действуют оба сосуда крови: есть ли у каждого свой список, не подтверждено, поэтому здесь показаны все кровавые свойства для амулетов.",
  "Replaces a suffix of your choice with a Bloodmark.":
    "Заменяет выбранный вами суффикс кровавой меткой.",
  "Replaces the modifiers you choose with Forgemarks: as many as you like.":
    "Заменяет выбранные вами свойства кузнечными метками: сколько угодно.",
  "Reforging turns each Forgemark into a random Fractured modifier of the same kind (a prefix stays a prefix), from these.":
    "Перековка превращает каждую кузнечную метку в случайное расколотое свойство того же вида (префикс остаётся префиксом) из этих.",
  "The marked modifier's family can come back too.":
    "Семейство помеченного свойства тоже может вернуться.",
  "Only on items of level {level} or less.": "Только на предметах уровня {level} или ниже.",
  "The {lord} omen only works on weapons and jewellery.":
    "Предзнаменование ({lord}) действует только на оружие и бижутерию.",
  "No desecrated modifier fits these options.":
    "Ни одно очернённое свойство не подходит под эти условия.",
  "Revealed at the Well of Souls: you pick one of the options offered (regular or Abyssal modifiers, marked ◆).":
    "Раскрывается у Колодца душ: вы выбираете один из предложенных вариантов (обычные свойства или свойства Бездны, отмеченные ◆).",
  "The item is full: a random modifier is removed first.":
    "Предмет заполнен: сначала удаляется случайное свойство.",
  "Omen of Abyssal Echoes: you can reroll the options once.":
    "Предзнаменование отголосков Бездны: варианты можно один раз сменить.",
  "Omen of Putrefaction: replaces every modifier with up to 6 Unrevealed ones and corrupts the item.":
    "Предзнаменование разложения: заменяет все свойства нераскрытыми (до 6) и оскверняет предмет.",
  "Guaranteed {lord} modifier (weapons and jewellery).":
    "Гарантированное свойство ({lord}; оружие и бижутерия).",
  "Omen: the item gets the maximum number of prefixes.":
    "Предзнаменование: предмет получает максимум префиксов.",
  "Omen: the item gets the maximum number of suffixes.":
    "Предзнаменование: предмет получает максимум суффиксов.",
  "No free affix: a Magic item has 1 prefix and 1 suffix at most.":
    "Нет свободного аффикса: у волшебного предмета не больше 1 префикса и 1 суффикса.",
  "Omen: adds a modifier of the same type as an existing one.":
    "Предзнаменование: добавляет свойство того же типа, что и одно из имеющихся.",
  "No free affix on the side the omens allow.":
    "Нет свободного аффикса на стороне, которую допускают предзнаменования.",
  "No free affix: {n} prefixes and {n2} suffixes at most.":
    "Нет свободного аффикса: не больше {n} {n|префикса|префиксов|префиксов} и {n2} {n2|суффикса|суффиксов|суффиксов}.",
  "Omen: adds two modifiers, but only one affix is free here: the second one may not fit.":
    "Предзнаменование: добавляет два свойства, но здесь свободен только один аффикс: второму может не хватить места.",
  "Omen: adds two modifiers.": "Предзнаменование: добавляет два свойства.",
  "Omen: catalyst quality is consumed to favour its modifier type.":
    "Предзнаменование: качество от катализатора расходуется, чтобы повысить шанс свойств его типа.",
  "No {side} to remove.": "Нечего удалять: {side}.",
  "Removes a random {side} first: the removed one's family can come back too.":
    "Сначала удаляет случайный {side}: семейство удалённого тоже может вернуться.",
  "modifier": "свойство",
  "No modifier of level {level}+ can roll on this item.":
    "На этом предмете не может появиться ни одно свойство уровня {level}+.",
  "Downloading… {percent}%": "Загрузка… {percent}%",
  "Go to hideout": "Перейти в убежище",
  "Development build: set it in the installed LazyPoe2, or this build would start with Windows.":
    "Сборка для разработки: включите это в установленном LazyPoe2, иначе с Windows будет запускаться эта сборка.",
  "Search the options…": "Поиск в настройках…",
  "Search the options": "Поиск в настройках",
  "Nothing found": "Ничего не найдено",
  "Currency bar": "Панель валюты",
  "One currency at a time: clicking one unticks the other":
    "Одна валюта за раз: выбор одной снимает другую",
  "Several at once: their lists are combined": "Несколько сразу: их списки объединяются",
  "Ticked in the overlay's currency bar when an item is shown, if it can be used on it: one at most, as the bar takes one at a time.":
    "Отмечена на панели валюты оверлея, когда показан предмет, если её можно к нему применить: не больше одной, так как панель принимает по одной.",
  "None by default": "По умолчанию нет",
  "Strike through the modifiers a currency would remove":
    "Зачёркивать свойства, которые удалила бы валюта",
  "seconds": "секунд",
  "Previous result (Shift + Enter)": "Предыдущий результат (Shift + Enter)",
  "Next result (Enter)": "Следующий результат (Enter)",
  "The author in game:": "Автор в игре:",
  "Bad gear": "Плохая вещь",
  "Awesome gear": "Отличная вещь",
  "Buttons on equipment: \"This is my gear\" saves the item shown as the one you wear (one per slot, three rings for the Ritualist), \"Compare\" puts it side by side with the item shown. Saving is done by hand only: reading what your character wears from the game would break GGG's rules. A shortcut can open the comparison (Options → Shortcuts, not set by default).":
    "Кнопки на экипировке: «Это моя экипировка» сохраняет показанный предмет как надетый на вас (по одному на ячейку, три кольца для Ритуалиста), «Сравнить» ставит его рядом с показанным. Сохранение только вручную: считывать из игры, что надето на персонаже, запрещают правила GGG. Сравнение можно открывать горячей клавишей (Настройки → Горячие клавиши, по умолчанию не назначена).",
  "Copies the hovered item and compares it with the one you saved as yours (\"This is my gear\" on an item). Not set by default: the Compare button on the item does the same.":
    "Копирует предмет под курсором и сравнивает его с тем, который вы сохранили как свой («Это моя экипировка» на предмете). По умолчанию не назначено: то же делает кнопка «Сравнить» на предмете.",
  "Choose which sections appear in Options.": "Выберите, какие разделы показывать в настройках.",
  "Customize sections": "Настроить разделы",
  "Show all sections": "Показать все разделы",
  "Check a section to show it; uncheck it to hide it. Hidden sections keep their settings, features and shortcuts active.":
    "Отметьте раздел, чтобы показать его; снимите отметку, чтобы скрыть. Настройки, функции и горячие клавиши скрытых разделов продолжают работать.",
  "Use Show all sections to make every section visible again.":
    "Нажмите «Показать все разделы», чтобы снова увидеть все.",
  "Unknown item": "Неизвестный предмет",
  "My saved gear:": "Моя сохранённая экипировка:",
  "None yet: copy your own item in game, then click \"This is my gear\" on it.":
    "Пока нет: скопируйте в игре свой предмет и нажмите на нём «Это моя экипировка».",
  "Forget this item (save another one from the overlay)":
    "Забыть этот предмет (другой можно сохранить из оверлея)",
  "Remove all": "Удалить всё",
  "Verdicts (score from … to …; an empty box has no limit):":
    "Вердикты (оценка от … до …; пустое поле — без предела):",
  "no min": "мин.",
  "no max": "макс.",
  "Colour of this verdict": "Цвет этого вердикта",
  "Overlay colours:": "Цвета оверлея:",
  "Most frequent tier mark (★ ⚠ ⛔)": "Самая частая отметка тиров (★ ⚠ ⛔)",
  "Title bar": "Заголовок окна",
  "Border": "Рамка",
  "Already used by the other colour": "Уже используется другим цветом",
  "Every modifier's tiers are worth points: 100 for T1, 90 for T2, 80 for T3… The item's score is the sum of its modifiers' points, shown at the top of the item with a verdict, and on the price check's listings. Change a modifier's points in its \"pts\" box (the best tier's points, each lower tier 10% less; \"per tier\" to type them one by one, 0 to ignore it).":
    "Тиры каждого свойства дают очки: 100 за T1, 90 за T2, 80 за T3… Оценка предмета — сумма очков его свойств; она показана вверху предмета вместе с вердиктом и на предложениях проверки цены. Очки свойства меняются в его поле «оч.» (очки лучшего тира, каждый следующий на 10% меньше; «за тир» — чтобы ввести их по одному, 0 — чтобы не учитывать).",
  "Bad up to 300, Good from 300 to 420, Awesome from 420":
    "Плохая — до 300, хорошая — от 300 до 420, отличная — от 420",
  "Default values": "Значения по умолчанию",
  "Clear all": "Очистить всё",
  "This removes every rule of the profile \"{name}\": all the tier marks (★ ⚠ ⛔) and the points you typed, on every item type. It can't be undone.":
    "Будут удалены все правила профиля «{name}»: все отметки тиров (★ ⚠ ⛔) и введённые вами очки для всех типов предметов. Отменить это нельзя.",
  "Yes, remove everything": "Да, удалить всё",
  "Colour the price check's listings by these verdicts (each verdict's listings highlighted, normal or dimmed, as chosen above)":
    "Окрашивать предложения проверки цены по этим вердиктам (предложения с каждым вердиктом выделены, обычные или приглушены, как выбрано выше)",
  "How the price check shows listings with this verdict":
    "Как проверка цены показывает предложения с этим вердиктом",
  "Listings highlighted": "Предложения выделены",
  "Listings normal": "Предложения обычные",
  "Listings dimmed": "Предложения приглушены",
  "Points back to 100 for T1, 90 for T2… and verdicts back to 300 / 420. Tier marks (★ ⚠ ⛔) are kept.":
    "Очки снова 100 за T1, 90 за T2…, а вердикты снова 300 / 420. Отметки тиров (★ ⚠ ⛔) сохраняются.",
  "Default points": "Очки по умолчанию",
  "This removes the points you typed on every modifier of the profile \"{name}\" (back to 100 for T1, 90 for T2…) and sets the verdicts back to 300 / 420. Your tier marks (★ ⚠ ⛔) are kept. It can't be undone.":
    "Будут удалены очки, введённые вами для всех свойств профиля «{name}» (снова 100 за T1, 90 за T2…), а вердикты вернутся к 300 / 420. Ваши отметки тиров (★ ⚠ ⛔) сохраняются. Отменить это нельзя.",
  "Yes, back to the default points": "Да, вернуть очки по умолчанию",
  "Total gear score: {n}": "Общая оценка экипировки: {n}",
  "{n} items, average {avg}": "{n} {n|предмет|предмета|предметов}, в среднем {avg}",
  "1 item": "1 предмет",
  "{a} from the gear score, {b} from the price check":
    "{a} из оценки экипировки, {b} из проверки цены",
  "Uniques (every type)": "Уникальные (все типы)",
  "Counted in the gear score": "Учитывается в оценке экипировки",
  "Scored and coloured in the price check": "Оценивается и окрашивается в проверке цены",
  "{n} not scored (types left out)": "{n} без оценки (исключённые типы)",
  "A type left out of the gear score gets no score or verdict (flasks and charms would always look bad, for example); left out of the price check, its listings are neither scored nor coloured. Left out of both by default: uniques (hard to scale), charms, flasks, coins, tablets and relics.":
    "Тип, исключённый из оценки экипировки, не получает ни оценки, ни вердикта (например, флаконы и обереги всегда выглядели бы плохо); если он исключён из проверки цены, его предложения не оцениваются и не окрашиваются. По умолчанию исключены отовсюду: уникальные (их трудно оценить), обереги, флаконы, монеты, плитки и реликвии.",
  "⚠ An endgame feature: the scores are made for high-level items. While levelling, almost everything you find will show as \"Bad gear\", which doesn't mean it is: a low-level item has low tiers by nature and can be the best you can get. Turn the gear score off while levelling if it gets in your way.":
    "⚠ Функция для эндгейма: оценки рассчитаны на предметы высокого уровня. Во время прокачки почти всё, что вы найдёте, будет «Плохой вещью», но это не значит, что так и есть: у предмета низкого уровня тиры низкие по определению, и он может быть лучшим из доступных. Если оценка мешает, отключите её на время прокачки.",
  "Weapon set not in use: left out of the total": "Набор оружия не используется: в итог не входит",
  "Only the set in use counts": "Учитывается только используемый набор",
  "Swap weapon sets, as in game: the other set counts in the total and is compared with":
    "Сменить набор оружия, как в игре: в итоге учитывается и сравнивается другой набор",
  "Set {n} in use: swap": "Используется набор {n}: сменить",
  "Both sets count": "Учитываются оба набора",
  "Highlight the most expensive line": "Выделять самую дорогую строку",
  "Background of the prices": "Фон цен",
  "Of the column beside the Runeshape window, and of the tiers' at the Well of Souls. It is as see-through as the overlay. Without a colour of your own, it is your theme's.": "Фон столбца рядом с окном рунотворческих узоров и столбца тиров у Колодца душ. Он так же прозрачен, как оверлей. Если цвет не выбран, используется фон темы.",
  "Your theme's background": "Фон темы",
  "The column of prices: from an idea and code by Crystilac.": "Столбец цен: по идее и коду Crystilac.",
  "Colour of the highlight": "Цвет выделения",
  "Its price is drawn in this colour, so the best reward of a list (tome, stash tab…) shows at a glance.":
    "Её цена выводится этим цветом, чтобы лучшая награда списка (том, вкладка тайника…) была видна сразу.",
  "Rarity searched at first (it can be changed in the price check)":
    "Редкость в начале поиска (её можно сменить в проверке цены)",
  "Normal items as Normal, magic items as Magic; rare items: no rarity filter":
    "Обычные предметы — среди обычных, волшебные — среди волшебных; редкие: без фильтра редкости",
  "Normal (white) and magic (blue) items are searched among items of the same rarity; rare ones whatever the rarity. Change it in the Rarity list, or in Options → Price check.":
    "Обычные (белые) и волшебные (синие) предметы ищутся среди предметов той же редкости, редкие — среди любой редкости. Это можно изменить в списке «Редкость» или в «Настройки → Проверка цены».",
  "No rarity filter: magic and rare items alike":
    "Без фильтра редкости: и волшебные, и редкие предметы",
  "The item's own rarity (a magic item: magic items only)":
    "Редкость самого предмета (волшебный предмет: только волшебные)",
  "no key": "нет клавиши",
  "Donate": "Пожертвовать",
  "I have a code": "У меня есть код",
  "Shortcuts": "Горячие клавиши",
  "Mod check": "Проверка свойств",
  "Copies the hovered item and shows the overlay.":
    "Копирует предмет под курсором и показывает оверлей.",
  "Keep overlay open (hold)": "Не закрывать оверлей (удерживать)",
  "Close overlay": "Закрыть оверлей",
  "Only active while the overlay is shown.": "Действует, только пока показан оверлей.",
  "Open the LazyPoe2 window": "Открыть окно LazyPoe2",
  "Works anywhere, even outside the game, and the key keeps working in other apps and in the game. Not set by default.":
    "Работает везде, даже вне игры, и клавиша продолжает действовать в других приложениях и в игре. По умолчанию не назначено.",
  "Not set": "Не назначено",
  "Press a key…": "Нажмите клавишу…",
  "Clear": "Очистить",
  "Reset shortcuts": "Сбросить горячие клавиши",
  "Reset overlay size and position": "Сбросить размер и положение оверлея",
  "\"{key}\" is already used by \"{name}\".": "«{key}» уже используется: «{name}».",
  "Saved: {name} = {key}": "Сохранено: {name} = {key}",
  "{name}: no shortcut.": "{name}: горячей клавиши нет.",
  "Press a key or mouse button… (click the key again to cancel)":
    "Нажмите клавишу или кнопку мыши… (щёлкните клавишу ещё раз, чтобы отменить)",
  "Plain left/right clicks need a modifier (Ctrl, Alt or Shift).":
    "Для простых щелчков левой/правой кнопкой нужен модификатор (Ctrl, Alt или Shift).",
  "Overlay size and position reset.": "Размер и положение оверлея сброшены.",
  "Shortcuts reset to defaults.": "Горячие клавиши сброшены к значениям по умолчанию.",
  "Startup and window": "Запуск и окно",
  "Start with Windows": "Запускать вместе с Windows",
  "LazyPoe2 waits in the tray, ready when you start the game.":
    "LazyPoe2 ждёт в области уведомлений, готовый к запуску игры.",
  "Hot corner": "Активный угол",
  "Keep the mouse in a corner of any screen to open LazyPoe2.":
    "Задержите курсор в углу любого экрана, чтобы открыть LazyPoe2.",
  "↖ Top left": "↖ Слева вверху",
  "Top right ↗": "Справа вверху ↗",
  "Also while the game is in front": "Также когда игра на переднем плане",
  "You can also set a shortcut to open the window, under Shortcuts, or click the tray icon.":
    "Окно можно открывать и горячей клавишей (раздел «Горячие клавиши») или щелчком по значку в области уведомлений.",
  "Items copied from a French game client are read too, whatever this setting.":
    "Предметы, скопированные из французского клиента игры, тоже читаются при любом выборе.",
  "Text size": "Размер текста",
  "Background opacity": "Непрозрачность фона",
  "You can also resize a pinned overlay with the mouse: the text size follows.":
    "Закреплённый оверлей можно растянуть и мышью: размер текста изменится вместе с ним.",
  "Shown in the overlay": "Что показывать в оверлее",
  "Text colours": "Цвета текста",
  "Item's modifiers": "Свойства предмета",
  "Possible modifiers": "Возможные свойства",
  "\"Can roll\" titles": "Заголовки «Может выпасть»",
  "Titles when a mod is lost": "Заголовки при потере свойства",
  "Default colours": "Цвета по умолчанию",
  "In the overlay and the main window.": "В оверлее и в главном окне.",
  "The main window always shows everything.": "Главное окно всегда показывает всё.",
  "beta": "бета",
  "Show the chance of each possible mod": "Показывать шанс каждого возможного свойства",
  "From the spawn weights published by poe2db. The chance is for one modifier added by each picked currency (or by any currency when none is picked). Approximate: some modifiers have no known weight, and the game may have changed.":
    "По весам, опубликованным на poe2db. Шанс указан для одного свойства, добавляемого каждой выбранной валютой (или любой, если ни одна не выбрана). Приблизительно: у некоторых свойств вес неизвестен, и игра могла измениться.",
  "When the overlay is too tall for the game window": "Если оверлей выше окна игры",
  "Two columns: prefixes and suffixes side by side, to see everything":
    "Два столбца: префиксы и суффиксы рядом, чтобы видеть всё",
  "One column: keep the width and scroll": "Один столбец: сохранить ширину и прокручивать",
  "Mod check (stays open)": "Проверка свойств (не закрывается)",
  "Same, but the overlay stays open when the mouse moves away: no key to hold.":
    "То же, но оверлей остаётся, когда курсор отведён: клавишу удерживать не нужно.",
  "Hold it, or the mod check key, while moving the mouse away.":
    "Удерживайте её или клавишу проверки свойств, пока отводите курсор.",
  "Default currencies": "Валюта по умолчанию",
  "Ticked in the overlay's currency bar when an item is shown, if they can be used on it.":
    "Отмечена на панели валюты оверлея, когда показан предмет, если её можно к нему применить.",
  "Reset to basic currencies": "Вернуть основную валюту",
  "About": "О программе",
  "What's new": "Что нового",
  " · free and open source (GPL-3.0) · it reads the clipboard, Client.txt, the screen when you ask for it, and the data of the trade site and poe.ninja":
    " · бесплатно, с открытым исходным кодом (GPL-3.0) · читает буфер обмена, Client.txt, экран по вашей просьбе и данные торгового сайта и poe.ninja",
  "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.":
    "Этот продукт никак не связан с Grinding Gear Games и не одобрен ею.",
  "Checking…": "Проверка…",
  "Check for updates": "Проверить обновления",
  "Check once a day": "Проверять раз в день",
  "Install {version} and restart": "Установить {version} и перезапустить",
  "GitHub page": "Страница на GitHub",
  "Discord server": "Сервер Discord",
  "While the game is in front, {key} is kept for this shortcut: the game and other tools (Exiled Exchange…) no longer receive it. GGG's rules allow one action in the game per key press, and this one already copies the item. Add Ctrl, Alt or Shift to avoid that.{known}":
    "Пока игра на переднем плане, {key} отведена этой горячей клавише: игра и другие программы (Exiled Exchange…) её больше не получают. Правила GGG разрешают одно действие в игре на одно нажатие, а это уже копирует предмет. Добавьте Ctrl, Alt или Shift, чтобы этого избежать.{known}",
  " Exiled Exchange uses F5 to go to your hideout.":
    " Exiled Exchange использует F5, чтобы перейти в ваше убежище.",
  "Record a problem": "Записать проблему",
  " · something goes wrong? Start a recording, do it again, stop, and send the report. It notes what LazyPoe2 does (shortcuts, the game window, the items you check, what the overlay shows), never what you type.":
    " · что-то не так? Начните запись, повторите действие, остановите и отправьте отчёт. В нём то, что делает LazyPoe2 (горячие клавиши, окно игры, проверяемые предметы, содержимое оверлея), но никогда то, что вы набираете.",
  "Start recording": "Начать запись",
  "Stop the recording": "Остановить запись",
  "Copy the report": "Скопировать отчёт",
  "Open the report": "Открыть отчёт",
  "Open the pictures ({n})": "Открыть снимки ({n})",
  "With the Alt colours on, a recording also keeps up to 5 pictures of the game when something in a tooltip wasn't recognised. A picture shows the whole game window, chat included. They stay on this computer and aren't in the report: nothing is sent. They are deleted an hour after the recording stops, or when a new one starts.": "Если цвета по Alt включены, запись сохраняет также до 5 снимков игры, когда что-то в описании не распознано. На снимке видно всё окно игры, включая чат. Снимки остаются на этом компьютере и не входят в отчёт: ничего не отправляется. Они удаляются через час после остановки записи или при начале новой.",
  "Stops by itself in {minutes} min.": "Остановится сама через {minutes} мин.",
  "Recording. Now do what causes the problem, then come back here and click Stop.":
    "Идёт запись. Сделайте то, что вызывает проблему, затем вернитесь сюда и нажмите «Остановить запись».",
  "Recording stopped. Click \"Copy the report\" and paste it (Ctrl + V) on Discord or GitHub.":
    "Запись остановлена. Нажмите «Скопировать отчёт» и вставьте его (Ctrl + V) в Discord или на GitHub.",
  "Report copied. Paste it (Ctrl + V) on Discord or GitHub. It holds what LazyPoe2 did and the items you checked, nothing else: read it before posting.":
    "Отчёт скопирован. Вставьте его (Ctrl + V) в Discord или на GitHub. В нём только то, что делал LazyPoe2, и проверенные вами предметы: прочтите его перед отправкой.",
  "Send feedback": "Оставить отзыв",
  "Copy diagnostic info": "Копировать данные диагностики",
  "Open the log": "Открыть журнал",
  "LazyPoe2 is free. If it saves you time, a small donation of any amount helps keep it going, and gets you a code that removes this button.":
    "LazyPoe2 бесплатен. Если он экономит вам время, небольшое пожертвование на любую сумму поможет ему развиваться, а вы получите код, который убирает эту кнопку.",
  "Donate with PayPal": "Пожертвовать через PayPal",
  "I donated: remove the button": "Я пожертвовал(а): убрать кнопку",
  "Name or e-mail used for the donation": "Имя или e-mail, указанные при пожертвовании",
  "Remove the button": "Убрать кнопку",
  "Diagnostic info copied. Paste it (Ctrl + V) in your bug report on GitHub. It has your settings and the end of the log, nothing personal: read it before posting.":
    "Данные диагностики скопированы. Вставьте их (Ctrl + V) в сообщение об ошибке на GitHub. В них ваши настройки и конец журнала, ничего личного: прочтите их перед отправкой.",
  "Donate button removed. Thanks a lot for supporting LazyPoe2!":
    "Кнопка пожертвования убрана. Большое спасибо за поддержку LazyPoe2!",
  "This code doesn't match this name or e-mail. Check both, as written in the e-mail you received.":
    "Этот код не подходит к этому имени или e-mail. Проверьте и то и другое по полученному письму.",
  "Version {version} is available.": "Доступна версия {version}.",
  "Chat commands": "Команды чата",
  "Those that were rolled: a value, e.g. 295(200-300)% increased Armour, or a choice, e.g. Grants Lesser Molten Affinity (the others are the same on every copy)": "Те, что выбраны случайно: значение, например 295(200-300)% повышение брони, или вариант, например «Дарует Lesser Molten Affinity» (остальные одинаковы на всех экземплярах)",
  "All of them": "Все",
  "None: searched by its name only": "Никакие: поиск только по названию",
  "best tiers (0: none)": "лучших тиров (0: нет)",
  "Open pathofexile.com": "Открыть pathofexile.com",
  "Main": "Основная",
  "Alternate": "Дополнительная",
  "Click to cancel": "Нажмите, чтобы отменить",
  "Click, then press the new key or mouse button":
    "Щёлкните, затем нажмите новую клавишу или кнопку мыши",
  "Your account": "Ваш аккаунт",
  "Your Path of Exile account name, with its # and 4 digits: pathofexile.com shows it at the top left once you're logged in (“Logged in as Name#1234”). Only used on this PC, to leave your own items for sale out of the prices: it isn't sent anywhere and nobody sees it.":
    "Имя вашего аккаунта Path of Exile вместе с # и 4 цифрами: pathofexile.com показывает его слева вверху после входа («Logged in as Name#1234»). Используется только на этом ПК, чтобы убрать из цен ваши собственные предметы: оно никуда не отправляется, и никто его не видит.",
  "Totals, defences and DPS are searched": "Поиск по суммам, защите и УВС",
  "Totals always ticked, whatever the tiers of their modifiers":
    "Суммы, отмеченные всегда, какими бы ни были тиры их свойств",
  "The item's defences (Armour, Evasion, Energy Shield)":
    "Защита предмета (броня, уклонение, энергетический щит)",
  "Resistance totals": "Суммы сопротивлений",
  "Backup": "Резервная копия",
  "Save your settings to a file, to bring them to another computer or after a reinstall, or share your build profiles (map marks and item rules) with a friend.":
    "Сохраните настройки в файл, чтобы перенести их на другой компьютер или вернуть после переустановки, либо поделитесь с другом профилями билдов (отметки карт и правила предметов).",
  "Only the build profiles": "Только профили билдов",
  "Map marks and item rules, nothing else: imported, they are added next to the profiles already there.":
    "Только отметки карт и правила предметов: при импорте они добавляются к уже имеющимся профилям.",
  "Leave out personal data": "Без личных данных",
  "Your account name and supporter code stay out of the file.":
    "Имя аккаунта и код поддержки не попадут в файл.",
  "Export…": "Экспорт…",
  "Import…": "Импорт…",
  "Build profiles exported.": "Профили билдов экспортированы.",
  "Settings exported.": "Настройки экспортированы.",
  "Build profiles added.": "Профили билдов добавлены.",
  "Settings imported.": "Настройки импортированы.",
  "Build profiles from LazyPoe2 {version}: {names}. They will be added next to yours.":
    "Профили билдов из LazyPoe2 {version}: {names}. Они будут добавлены к вашим.",
  "Settings from LazyPoe2 {version}, with the profiles {names}.":
    "Настройки из LazyPoe2 {version} с профилями {names}.",
  "They replace all your current settings (shortcuts, overlay, profiles…).":
    "Они заменят все ваши текущие настройки (горячие клавиши, оверлей, профили…).",
  "Travel to the seller's hideout (with your trade-site login, at your own risk)":
    "Перейти в убежище продавца (с вашим входом на торговый сайт, на ваш страх и риск)",
  "Travel to the seller's hideout: needs your pathofexile.com login (Options → Price check)":
    "Переход в убежище продавца: нужен ваш вход на pathofexile.com (Настройки → Проверка цены)",
  "To travel to hideouts from here, add your pathofexile.com login in Options → Price check.":
    "Чтобы переходить в убежища отсюда, добавьте вход на pathofexile.com в «Настройки → Проверка цены».",
  "Travelling…": "Переход…",
  "The house button travels to the seller's hideout: at your own risk.":
    "Кнопка с домиком переносит в убежище продавца: на ваш страх и риск.",
  "The trade site asks to wait: nothing more is sent for {secs} s.":
    "Торговый сайт просит подождать: ничего не отправляется ещё {secs} с.",
  "A travel is already waiting for its answer: this click sent nothing.":
    "Переход уже ждёт ответа: этот щелчок ничего не отправил.",
  "Travel to hideout is off, or no login is saved: see Options → Price check.":
    "Переход в убежище выключен или вход не сохранён: см. «Настройки → Проверка цены».",
  "This offer has no travel ticket: open it on the trade site.":
    "У этого предложения нет билета на переход: откройте его на торговом сайте.",
  "No answer from the trade site. The travel may still have started: look at the game before you click again.":
    "Торговый сайт не ответил. Переход мог всё же начаться: посмотрите в игру, прежде чем нажимать снова.",
  "The trade site didn't accept this travel: the item may be sold. Nothing was sent again.":
    "Торговый сайт не принял этот переход: возможно, предмет продан. Повторно ничего не отправлялось.",
  "Travel to a seller's hideout": "Переход в убежище продавца",
  "Turned on": "Включено",
  "Turned off": "Выключено",
  "Adds a house button next to the offers: one click takes your character to the seller's hideout. Off unless you turn it on.":
    "Добавляет рядом с предложениями кнопку с домиком: один щелчок переносит вашего персонажа в убежище продавца. Выключено, пока вы сами не включите.",
  "Turn on": "Включить",
  "Sign out": "Выйти",
  "Trade-site login": "Вход на торговый сайт",
  "With your login saved, your price checks and searches go to www.pathofexile.com with your account. The site then allows more of them, not faster ones: up to 60 in 5 minutes instead of 30, still 15 a minute (measured on 27 December 2026; GGG can change this).": "Когда вход сохранён, ваши проверки цены и поиски уходят на www.pathofexile.com с вашим аккаунтом. Сайт тогда разрешает больше поисков, но не более быстрых: до 60 за 5 минут вместо 30, по-прежнему 15 в минуту (измерено 27 декабря 2026 года; GGG может это изменить).",
  "At your own risk: GGG has not documented these searches, nor this use of your login, for other apps, and the site can link them to your account. Sign out to search without an account.": "На ваш страх и риск: GGG не документировала для других приложений ни эти поиски, ни такое использование вашего входа, и сайт может связать их с вашим аккаунтом. Выйдите, чтобы искать без аккаунта.",
  "Your login is the POESESSID of the Path of Exile website. It gives access to your account: anyone who has it is logged in as you. Never share it, never post it.": "Ваш вход — это POESESSID сайта Path of Exile. Он даёт доступ к вашему аккаунту: любой, у кого он есть, входит как вы. Никому его не давайте и нигде не публикуйте.",
  "It also needs your trade-site login, above.": "Нужен ещё ваш вход на торговый сайт, выше.",
  "It is sent only to www.pathofexile.com, over HTTPS: with each of your price checks and searches and the offers they ask for, and with a travel if you turned that on. The site only gives the travel ticket to a logged-in account.": "Он отправляется только на www.pathofexile.com по HTTPS: с каждой вашей проверкой цены и каждым поиском, с запросом их предложений, а также при переходе, если вы его включили. Сайт выдаёт билет на переход только вошедшему аккаунту.",
  "“Sign out” deletes it from this PC and turns travel off. “Turn off” only stops the travel: the login stays, for your searches.": "«Выйти» удаляет его с этого ПК и выключает переход. «Выключить» останавливает только переход: вход остаётся для ваших поисков.",
  "Turn off": "Выключить",
  "Travel to hideout is off. A saved login stays, for your searches.": "Переход в убежище выключен. Сохранённый вход остаётся для ваших поисков.",
  "Travel to hideout is on.": "Переход в убежище включён.",
  "Paste it here and click Save. Your next search goes with your account.": "Вставьте его сюда и нажмите «Сохранить». Следующий поиск уйдёт с вашим аккаунтом.",
  "Login deleted from this PC. Travel to hideout is off.": "Вход удалён с этого ПК. Переход в убежище выключен.",
  "Off by default, and at your own risk: read the warning and More information about this in Options → Price check. Save your trade-site login there, then tick the box and turn travel on.": "По умолчанию выключено и на ваш страх и риск: прочтите предупреждение и «Подробнее об этом» в «Настройки → Проверка цены». Сохраните там вход на торговый сайт, затем поставьте отметку и включите переход.",
  "Turn off, in the same place, removes the buttons and keeps your login for your searches. Sign out deletes the login and turns travel off.": "«Выключить» в том же месте убирает кнопки и сохраняет вход для ваших поисков. «Выйти» удаляет вход и выключает переход.",
  "Optional: save your trade-site login in Options → Price check, and your price checks and searches go with your account. Travel to a seller's hideout is a separate choice, off by default.": "Необязательно: сохраните вход на торговый сайт в «Настройки → Проверка цены», и ваши проверки цены и поиски пойдут с вашим аккаунтом. Переход в убежище продавца — отдельный выбор, по умолчанию выключенный.",
  "When the site recognises the account, it allows more searches, not faster ones: up to 60 in 5 minutes instead of 30, but still 15 a minute (measured on 27 December 2026). This isn't guaranteed: GGG can change these limits, and you may still have to wait.": "Когда сайт распознаёт аккаунт, он разрешает больше поисков, но не более быстрых: до 60 за 5 минут вместо 30, но по-прежнему 15 в минуту (измерено 27 декабря 2026 года). Это не гарантировано: GGG может изменить эти лимиты, и иногда всё равно придётся ждать.",
  "At your own risk: GGG hasn't documented this use of the login for other apps. It gives access to your account: never share it. Sign out deletes it from this PC, and searches go without an account.": "На ваш страх и риск: GGG не документировала такое использование входа для других приложений. Он даёт доступ к вашему аккаунту: никому его не давайте. «Выйти» удаляет его с этого ПК, и поиск идёт без аккаунта.",
  "Optional, off by default, at your own risk: a house button next to the offers. It needs your trade-site login, saved in Options → Price check; turning travel off keeps that login for your searches. GGG hasn't documented it for other apps, and your account could be sanctioned. Read Options → Price check before turning it on.": "Необязательно, по умолчанию выключено, на ваш страх и риск: кнопка с домиком рядом с предложениями. Нужен вход на торговый сайт, сохранённый в «Настройки → Проверка цены»; если выключить переход, вход остаётся для ваших поисков. GGG не документировала её для других приложений, и ваш аккаунт может получить санкции. Прочтите «Настройки → Проверка цены», прежде чем включать.",
  "Where do I find it?": "Где его найти?",
  "In your browser, open pathofexile.com and log in.":
    "Откройте в браузере pathofexile.com и войдите.",
  "Press F12 to open the developer tools.": "Нажмите F12, чтобы открыть инструменты разработчика.",
  "Chrome, Edge, Opera, Brave: tab Application → Cookies → https://www.pathofexile.com. Firefox: tab Storage → Cookies → https://www.pathofexile.com.":
    "Chrome, Edge, Opera, Brave: вкладка Application → Cookies → https://www.pathofexile.com. Firefox: вкладка Storage → Cookies → https://www.pathofexile.com.",
  "Find the line named POESESSID and copy its value (32 letters and digits).":
    "Найдите строку POESESSID и скопируйте её значение (32 буквы и цифры).",
  "Logging out of the website makes this login stop working.":
    "Если выйти из аккаунта на сайте, этот вход перестанет работать.",
  "Travel to hideout is on. It also needs your login, above.":
    "Переход в убежище включён. Нужен ещё ваш вход, выше.",
  "Login saved on this PC.": "Вход сохранён на этом ПК.",
  "Tick the box first.": "Сначала поставьте отметку.",
  "This doesn't look like a POESESSID (32 letters and digits).":
    "Это не похоже на POESESSID (32 буквы и цифры).",
  "Windows could not encrypt it.": "Windows не удалось зашифровать его.",
  "⚠ Use at your own risk. This button uses a part of the Path of Exile website that GGG has not documented for other apps. GGG's rules forbid reverse-engineering those parts and say that breaking the rules can get the accounts of the developer and of the users closed. LazyPoe2 can't protect you from that and can't be held responsible.":
    "⚠ Используйте на свой страх и риск. Эта кнопка обращается к части сайта Path of Exile, которую GGG не документировала для других приложений. Правила GGG запрещают обратную разработку таких частей и гласят, что за нарушение могут быть закрыты аккаунты разработчика и пользователей. LazyPoe2 не может защитить вас от этого и не несёт за это ответственности.",
  "I understand that my account could be sanctioned or banned, and I turn this on at my own risk.":
    "Я понимаю, что мой аккаунт может получить санкции или блокировку, и включаю это на свой страх и риск.",
  "More information about this": "Подробнее об этом",
  "Does GGG name this button?": "Упоминает ли GGG эту кнопку?",
  "No. We found no official text that names or bans a “Travel to Hideout” button in an overlay. We found none that allows it either.":
    "Нет. Мы не нашли официального текста, который называл бы или запрещал кнопку «Travel to Hideout» в оверлее. Разрешающего мы тоже не нашли.",
  "What GGG's rules say (exact quotes)": "Что говорят правила GGG (точные цитаты)",
  "Our translation:": "Наш перевод:",
  "Developer docs": "Документация для разработчиков",
  "Requests for access to any other internal website APIs or in-game resources will be denied. It is against our Terms of Use (section 7i) to reverse-engineer endpoints outside of this documentation.":
    "Запросы на доступ к любым другим внутренним API сайта или игровым ресурсам будут отклонены. Обратная разработка конечных точек вне этой документации противоречит нашим Условиям использования (раздел 7i).",
  "Introducing features against these guidelines or our Terms of Use can result in account termination for you as well as your users.":
    "Добавление функций вопреки этим указаниям или нашим Условиям использования может привести к закрытию аккаунтов, как вашего, так и ваших пользователей.",
  "The resulting function may only perform one action that interacts with the game":
    "Полученная функция может выполнять только одно действие, взаимодействующее с игрой",
  "Terms of Use (clause 7: what is forbidden without GGG's written approval; clause 17: closing an account)":
    "Условия использования (пункт 7: что запрещено без письменного согласия GGG; пункт 17: закрытие аккаунта)",
  "Utilise any automated software or 'bots' in relation to your access or use of the Website, Materials or Services.":
    "Использовать любое автоматизированное программное обеспечение или «ботов» в связи с доступом к Сайту, Материалам или Услугам или их использованием.",
  "Knowingly perform any actions that may cause the computers used to support the Website, Materials and Services (the \"Servers\") to become overloaded or crash.":
    "Сознательно совершать любые действия, которые могут вызвать перегрузку или сбой компьютеров, обслуживающих Сайт, Материалы и Услуги («Серверы»).",
  "Grinding Gear Games will not be required to provide you with prior notice or explanation":
    "Grinding Gear Games не обязана предварительно уведомлять вас или давать объяснения",
  "GGG's announcement about POESESSID, 14 December 2022":
    "Объявление GGG о POESESSID, 14 декабря 2022",
  "The secure way of granting tools access to your data is via OAuth.":
    "Безопасный способ дать инструментам доступ к вашим данным — OAuth.",
  "sharing any login information with other people is specifically against Path of Exile's terms of use":
    "передача любых данных для входа другим людям прямо противоречит условиям использования Path of Exile",
  "GGG staff on the forum, 16 February 2024": "Сотрудник GGG на форуме, 16 февраля 2024",
  "Unfortunately, we cannot comment on the legality of third-party tools":
    "К сожалению, мы не можем комментировать законность сторонних инструментов",
  "How the button works": "Как работает кнопка",
  "One click sends one request to the official trade site with your own login, as the site's own button does. No travel is asked for without your click, and nothing is sent again by itself.":
    "Один щелчок отправляет один запрос на официальный торговый сайт с вашим собственным входом, как это делает кнопка самого сайта. Без вашего щелчка переход не запрашивается, и ничего не отправляется повторно само.",
  "The address it uses isn't in GGG's list of documented APIs.":
    "Используемого адреса нет в списке документированных API от GGG.",
  "It uses your login to the site (POESESSID), not OAuth.":
    "Используется ваш вход на сайт (POESESSID), а не OAuth.",
  "GGG's list of documented APIs": "Список документированных API от GGG",
  "What this means (our reading, not GGG's words)":
    "Что это значит (наше толкование, не слова GGG)",
  "The most likely problem is the undocumented address, whatever the number of clicks. One click for one travel avoids automation; it does not make the address allowed.":
    "Вероятнее всего, проблема — в недокументированном адресе, сколько бы ни было щелчков. Один щелчок на один переход исключает автоматизацию, но не делает адрес разрешённым.",
  "We don't know of a ban given for this. That proves nothing: there may have been some.":
    "Нам неизвестны блокировки за это. Это ничего не доказывает: они могли быть.",
  "The safest choice": "Самый безопасный выбор",
  "Leave it off, and use the button on the official trade site.":
    "Не включать и пользоваться кнопкой на официальном торговом сайте.",
  "What LazyPoe2 does with your login": "Что LazyPoe2 делает с вашим входом",
  "It is encrypted on this PC: only your Windows account can read it.":
    "Он зашифрован на этом ПК: прочитать его может только ваша учётная запись Windows.",
  "The trade site limits searches: try again in {min} min {secs} s.":
    "Торговый сайт ограничивает поиск: повторите через {min} мин {secs} с.",
  "The wait asked by the trade site is over: you can search again.":
    "Ожидание, которого требовал торговый сайт, закончилось: можно искать снова.",
  "Same search as {age} ago: result reused, nothing sent.":
    "Такой же поиск был {age} назад: показан тот же результат, ничего не отправлено.",
  "{age} ago": "{age} назад",
  "Searched {age} ago.":
    "Поиск выполнен {age} назад.",
  "Sends this search to the trade site again, for the current offers. It counts towards the site's limit.":
    "Снова отправляет этот поиск на торговый сайт, чтобы получить текущие предложения. Он учитывается в лимите сайта.",
  "Searches: with your account.":
    "Поиск: с вашим аккаунтом.",
  "Searches: with your account, recognised by the trade site.":
    "Поиск: с вашим аккаунтом, торговый сайт его распознал.",
  "Searches: without an account.":
    "Поиск: без аккаунта.",
  "The same search asked again shortly after shows the same result, with its age, and sends nothing: Refresh asks the trade site again. When the site asks to wait, the seconds left are shown.":
    "Тот же поиск, повторённый вскоре, показывает тот же результат и его возраст и ничего не отправляет: «Обновить» снова запрашивает торговый сайт. Когда сайт просит подождать, показаны оставшиеся секунды.",
  "It is never written in the logs, the exported files or the diagnostic info.":
    "Он никогда не записывается в журналы, экспортированные файлы и данные диагностики.",
  "Official pages read on 23 December 2026: they may have changed since.":
    "Официальные страницы прочитаны 23 декабря 2026: с тех пор они могли измениться.",
  "A house button then shows next to the Instant Buyout offers and the exchange's sellers. One click sends one travel request; none is sent without your click.":
    "После этого кнопка с домиком появляется рядом с предложениями с мгновенным выкупом и у продавцов на бирже. Один щелчок отправляет один запрос на переход; без вашего щелчка ничего не отправляется.",
  "When the trade site refuses or asks to wait, LazyPoe2 says so and doesn't try again by itself.":
    "Если торговый сайт отказывает или просит подождать, LazyPoe2 сообщает об этом и не повторяет попытку сам.",
  "The file also holds an account name.": "В файле есть и имя аккаунта.",
  "Your account name and supporter code stay as they are.":
    "Имя вашего аккаунта и код поддержки останутся прежними.",
  "Add them": "Добавить их",
  "Replace my settings": "Заменить мои настройки",
  "global: {rule}": "общее: {rule}",
  "The global rule applies here, until you set one for this item type.":
    "Здесь действует общее правило, пока вы не зададите своё для этого типа предметов.",
  "Mark the tiers of a modifier ★ green (wanted), ⚠ orange (fair) or ⛔ red (too low): the overlay colours them, with a summary at the top of the item. Each mark has a tier range (\"from\" and \"to\"; one box for one tier, none for every tier), and any can stay off. Click a modifier in the overlay, or set it here.":
    "Отмечайте тиры свойства: ★ зелёным (нужно), ⚠ оранжевым (средне) или ⛔ красным (слишком низко): оверлей окрашивает их и показывает сводку вверху предмета. У каждой отметки свой диапазон тиров («от» и «до»; одно поле — один тир, ни одного — все тиры), и любую можно не включать. Щёлкните свойство в оверлее или настройте его здесь.",
  "Build profiles": "Профили билдов",
  "One profile per build: what's dangerous or good for one character may not be for another. Each profile has its own map marks and item rules; the map check and the item check use the active one.":
    "Один профиль на билд: опасное или хорошее для одного персонажа может не быть таким для другого. У каждого профиля свои отметки карт и правила предметов; проверка карты и проверка предметов используют активный.",
  "Active profile": "Активный профиль",
  "A new profile with the same marks and rules": "Новый профиль с теми же отметками и правилами",
  "{marks} map marks · {rules} item rules": "отметок карт: {marks} · правил предметов: {rules}",
  "Create, copy or rename profiles in Build profiles.":
    "Создавайте, копируйте и переименовывайте профили в разделе «Профили билдов».",
  "Colour each modifier by its tier": "Окрашивать каждое свойство по его тиру",
  "One rule per modifier, for every item.": "Одно правило на свойство для всех предметов.",
  "One rule per modifier, and other tiers for some item types (life on helmets…).":
    "Одно правило на свойство и другие тиры для некоторых типов предметов (здоровье на шлемах…).",
  "By item type": "По типу предмета",
  "Separate rules for each item type: helmets, gloves, bows…":
    "Отдельные правила для каждого типа предметов: шлемы, перчатки, луки…",
  "Rules for": "Правила для",
  "Every item (global rules)": "Все предметы (общие правила)",
  "Only with a rule": "Только с правилом",
  "{n} rules": "{n} {n|правило|правила|правил}",
  "Rules for {type} replace the global ones on that item type. Without one, the global rule applies (shown greyed).":
    "Правила для типа «{type}» заменяют на нём общие. Если своего правила нет, действует общее (показано серым).",
  "{n} tiers at most": "не больше {n} {n|тира|тиров|тиров}",
  "Profile {n}": "Профиль {n}",
  "Delete": "Удалить",
  "Waystones": "Путевые камни",
  "Search a modifier…": "Найти свойство…",
  "Only marked": "Только отмеченные",
  "Colour a waystone's stats by their values": "Выделять цветом показатели путевого камня по их значениям",
  "Good from": "Хорошо от",
  "Best from": "Отлично от",
  "What a waystone shows at its top, such as item rarity, revives or drop chance: in the map check, where a click on a stat opens these same limits, and on the game's tooltip while Alt is held.": "То, что путевой камень показывает сверху: редкость предметов, возрождения, шанс выпадения и другое. В проверке карты, где щелчок по показателю открывает эти же пределы, и в описании предмета в игре, пока удерживается Alt.",
  "These limits are the active profile's. Good and best: empty or 0, never. Dangerous and brick: an empty box has no limit, both empty is never. When several fit: brick, then dangerous, best, good. The limits set at first are only a starting point: adjust them to your maps.": "Эти пределы относятся к активному профилю. Хорошо и отлично: пусто или 0 — никогда. Опасно и непроходимо: пустое поле — без границы, оба пустые — никогда. Если подходит несколько: непроходимо, затем опасно, отлично, хорошо. Начальные пределы — лишь отправная точка: подстройте их под свои карты.",
  "Click again to confirm": "Нажмите ещё раз для подтверждения",
  "Default limits": "Пределы по умолчанию",
  "Colours, for every profile": "Цвета, для всех профилей",
  "Good stats": "Хорошие показатели",
  "Best stats": "Отличные показатели",
  "Brick": "Непроходимо",
  "The colours set at first: those of your tier marks on the game's tooltip (Options → Item check), and an orange closer to red for dangerous": "Исходные цвета: как у ваших отметок тиров в описании предмета в игре (Настройки → Проверка предмета), а для «опасно» — оранжевый ближе к красному",
  "Good and best limits: from an idea and code by Crystilac.": "Пределы «хорошо» и «отлично»: по идее и коду Crystilac.",
  "From this value (empty or 0: never)": "От этого значения (пусто или 0: никогда)",
  "Brick for this profile.": "Непроходимо для этого профиля.",
  "Dangerous for this profile.": "Опасно для этого профиля.",
  "Best for this profile.": "Отлично для этого профиля.",
  "Good for this profile.": "Хорошо для этого профиля.",
  "Click: its limits.": "Щелчок: его пределы.",
  "Click a waystone's stat above them (revives, item rarity, drop chance…) to turn on its colours and set its limits: good from, best from, and a range for dangerous or brick, such as brick at 0 revives. The same limits are in Options → Map check, by profile, with the colours. With Alt held, the game's own tooltip takes these colours too, when both the name and the value are read for certain.": "Щёлкните по показателю путевого камня над ними (возрождения, редкость предметов, шанс выпадения…), чтобы включить цвета и задать пределы: хорошо от, отлично от и диапазон для опасного или непроходимого, например непроходимо при 0 возрождений. Те же пределы — в Настройки → Проверка карты, для каждого профиля, вместе с цветами. При удержании Alt описание предмета в игре тоже получает эти цвета, если и название, и значение прочитаны точно.",
  "Clear marks": "Снять отметки",
  "Click again to delete": "Нажмите ещё раз, чтобы удалить",
  "Click again to clear": "Нажмите ещё раз, чтобы очистить",
  "No modifier matches.": "Ни одно свойство не подходит.",
  "Name of this profile": "Название этого профиля",
  "Brick: can't run it with this build": "Непроходимо: с этим билдом карту не пройти",
  "Show the map check for waystones and tablets":
    "Показывать проверку карты для путевых камней и плиток",
  "With the mod check shortcut, a waystone or tablet opens on its map check: bricks (can't run it) in red, dangerous modifiers in orange, wanted ones in green. Tabs switch to crafting or price. Click a modifier in the overlay, or here, to mark it.":
    "По клавише проверки свойств путевой камень или плитка открывается на проверке карты: непроходимые свойства красным, опасные оранжевым, нужные зелёным. Вкладки переключают на крафт или цену. Щёлкните свойство в оверлее или здесь, чтобы отметить его.",
  "Colour the game's own tooltip while Alt is held": "Окрашивать описание предмета в игре, пока зажат Alt",
  "Delay before reading the tooltip": "Задержка перед чтением описания",
  "When a rare or magic item is seen without its tiers, a small sign beside its name says to release Alt and press it again. An unidentified item has none.": "Если редкий или волшебный предмет виден без тиров, небольшая подсказка рядом с его названием просит отпустить Alt и нажать снова. У неопознанного предмета тиров нет.",
  "No tier seen: release Alt and press it again": "Тиры не видны: отпустите Alt и нажмите снова",
  "ms (50 by default). Shorter, the colours come sooner. If nothing is coloured, or if the colours are out of place, make it longer: a slower computer needs more time to show the game's detailed tooltip. Applies from the next press.": "мс (по умолчанию 50). Чем меньше, тем раньше появляются цвета. Если ничего не окрашивается или цвета смещены, увеличьте задержку: более медленному компьютеру нужно больше времени, чтобы показать подробное описание игры. Действует со следующего нажатия.",
  "Hold Alt over an item: each modifier marked in Options → Item check takes its mark's colour on the game's tooltip. For rare and magic items, in a game in English, French, Spanish, Russian, Korean or Traditional Chinese. A line that isn't recognised for certain keeps the game's colour. Each press of Alt reads the screen once: for another item, release Alt and press it again. LazyPoe2 sends no key and never touches the clipboard.": "Зажмите Alt, наведя курсор на предмет: каждое свойство, отмеченное в «Настройки → Проверка предмета», получает цвет своей отметки прямо в описании игры. Для редких и волшебных предметов, в игре на английском, французском, испанском, русском, корейском или традиционном китайском. Строка, которая не распознана наверняка, сохраняет цвет игры. Каждое нажатие Alt читает экран один раз: для другого предмета отпустите Alt и нажмите снова. LazyPoe2 не отправляет никаких клавиш и никогда не трогает буфер обмена.",
  "The game's language is the one of the last item you copied with LazyPoe2: after each start, copy one first, with the price check for example. Russian, Korean and Traditional Chinese also need Windows' text recognition for that language: without it, nothing is coloured, and Options → Item check says how to add it.": "Язык игры определяется по последнему предмету, скопированному с помощью LazyPoe2: после каждого запуска сначала скопируйте какой-нибудь предмет, например проверкой цены. Для русского, корейского и традиционного китайского нужно ещё распознавание текста Windows на этом языке: без него ничего не окрашивается, а в «Настройки → Проверка предмета» написано, как его добавить.",
  "Only English was tested in the game. In the other languages, colours may be missing or wrong: tell us on Discord whether it works or not, with a screenshot of the item's tooltip if you can.": "В игре проверен только английский. На других языках цвета могут отсутствовать или быть неверными: напишите нам в Discord, работает это или нет, по возможности со снимком описания предмета.",
  "Nothing can be coloured on this computer yet: Windows has no text recognition for English, French or Spanish. To add it, open Windows Settings → Time & language → Language & region → Add a language, choose one of the three and install it with its optional features. This message goes away once it is there.": "На этом компьютере пока ничего нельзя окрасить: в Windows нет распознавания текста для английского, французского или испанского. Чтобы добавить его, откройте Параметры Windows → Время и язык → Язык и регион → Добавить язык, выберите один из трёх и установите его с дополнительными компонентами. Это сообщение исчезнет, когда он появится.",
  "Nothing can be coloured in this language yet: Windows has no text recognition for it on this computer. To add it, open Windows Settings → Time & language → Language & region → Add a language, choose {language} and install it with its optional features. This message goes away once it is there.": "На этом языке пока ничего нельзя окрасить: на этом компьютере в Windows нет распознавания текста для него. Чтобы добавить его, откройте Параметры Windows → Время и язык → Язык и регион → Добавить язык, выберите {language} и установите его с дополнительными компонентами. Это сообщение исчезнет, когда он появится.",
  "Or open PowerShell as administrator and run this line (it can take several minutes):": "Или откройте PowerShell от имени администратора и выполните эту строку (это может занять несколько минут):",
  "Waystones and tablets too: each line you marked in the map check takes its mark's colour, brick as low tiers, dangerous as fair, wanted as good. Nothing is coloured on them when the map check is turned off, and their tier labels keep the game's colour.": "Путевые камни и плитки тоже: каждая строка, отмеченная в проверке карты, получает цвет своей отметки: непроходимое — как низкие тиры, опасное — как средние, желаемое — как хорошие. Если проверка карты отключена, на них ничего не окрашивается, а метки тиров сохраняют цвет игры.",
  "Not for unique or normal items. Jewels, flasks, charms and relics were never tried on a real screen. If nothing is coloured, click in the game first: it must be the active window.": "Не для уникальных и обычных предметов. Самоцветы, флаконы, обереги и реликвии ни разу не проверялись на настоящем экране. Если ничего не окрашивается, сначала щёлкните в игре: её окно должно быть активным.",
  "Print Screen leaves the colours on: keep Alt held to take a picture of them.": "Print Screen не убирает цвета: удерживайте Alt, чтобы сделать их снимок.",
  "Hold Alt over an item: the game's own tooltip takes the colours of your tier marks, and its best tiers stand out. On a waystone or tablet, it takes those of your map check marks. On by default; turn it off in Options → Item check. The game can be in English, French, Spanish, Russian, Korean or Traditional Chinese, but only English was tested in the game.": "Зажмите Alt, наведя курсор на предмет: описание в игре получает цвета ваших отметок тиров, а лучшие тиры выделяются. На путевом камне или плитке оно получает цвета ваших отметок из проверки карты. Включено по умолчанию; отключается в «Настройки → Проверка предмета». Игра может быть на английском, французском, испанском, русском, корейском или традиционном китайском, но в игре проверен только английский.",
  "Colours with Alt: {language}": "Цвета по Alt: {language}",
  "Nothing can be coloured yet: Windows can't read this language on this computer. What to do is in Options → Item check.": "Пока ничего нельзя окрасить: Windows не может читать этот язык на этом компьютере. Что делать, написано в «Настройки → Проверка предмета».",
  "This language couldn't be tested in the game: colours may be missing or wrong. Tell us on Discord whether it works or not, with a screenshot of the item's tooltip if you can.": "Этот язык не удалось проверить в игре: цвета могут отсутствовать или быть неверными. Напишите нам в Discord, работает это или нет, по возможности со снимком описания предмета.",
  "Nothing is kept on your computer, except while you record a problem (Options → About).": "На вашем компьютере ничего не сохраняется, кроме как во время записи проблемы («Настройки → О программе»).",
  "Highlight the tier labels (T1, T2…)": "Выделять метки тиров (T1, T2…)",
  "Colour of the tier labels": "Цвет меток тиров",
  "At the right of the game's tooltip, whether the modifier is marked or not. Tiers to highlight:": "Справа в описании игры, отмечено свойство или нет. Какие тиры выделять:",
  "Colours of your marks on the game's tooltip": "Цвета ваших отметок в описании игры",
  "★ good tiers": "★ хорошие тиры",
  "⚠ fair tiers": "⚠ средние тиры",
  "⛔ low tiers": "⛔ низкие тиры",
  "Colours on the game's tooltip": "Цвета в описании предмета игры",
  "On by default. Turn it off, or change its colours, its tiers and its delay, in Options → Item check.": "Включено по умолчанию. Отключить или изменить цвета, тиры и задержку можно в «Настройки → Проверка предмета».",
  "Read the screen ({key})": "Прочитать экран ({key})",
  "For what can't be copied. On the Well of Souls: the tier of each option, for the item shown on screen. On the Runeshape tome: the price of each rune in a column beside the window, until you press a key, click or scroll (10 seconds at most). LazyPoe2 reads the screen with Windows' text recognition only when you press the key, and sends nothing to the game. Turned off, the key goes back to the game.":
    "Для того, что нельзя скопировать. У Колодца душ: тир каждого варианта для предмета, показанного на экране. В томе рунотворческих узоров: цена каждой руны в столбце рядом с окном, пока вы не нажмёте клавишу, не щёлкнете или не прокрутите (не дольше 10 секунд). LazyPoe2 читает экран распознаванием текста Windows, только когда вы нажимаете клавишу, и ничего не отправляет в игру. Если функция выключена, клавиша возвращается игре.",
  "Read the screen (experimental)": "Чтение экрана (экспериментально)",
  "For what can't be copied: the tiers of the Well of Souls' options, the prices of the Runeshape tome's runes. Nothing is sent to the game. Turn it on or off in Options → Experimental.":
    "Для того, что нельзя скопировать: тиры вариантов Колодца душ, цены рун в томе рунотворческих узоров. В игру ничего не отправляется. Включается и выключается в «Настройки → Экспериментально».",
  "Price check bars": "Строки проверки цены",
  "As the settings below say (tiers, totals, uniques)":
    "Как в настройках ниже (тиры, суммы, уникальные)",
  "All or None replaces the choices of rows below: tiers, totals, always-ticked totals, a unique's lines and waystones. The rarity and a unique's Corrupted state keep their own settings. Base only still searches the base alone.":
    "«Все» или «Никакие» заменяют настройки строк ниже: тиры, суммы, всегда отмеченные суммы, строки уникального предмета и путевые камни. Для редкости и состояния «Осквернено» у уникального предмета действуют их собственные настройки. «Только основа» по-прежнему ищет одну основу.",
  "None of them": "Никакие",
  "Total maximum Life": "Всего к максимуму здоровья",
  "Attribute totals (Strength, Dexterity, Intelligence)":
    "Суммы характеристик (сила, ловкость, интеллект)",
  "Only these total rows, never the modifiers themselves. Unticked: a total is ticked when one of its modifiers is.":
    "Только эти строки сумм, но не сами свойства. Без отметки: сумма отмечается, когда отмечено одно из её свойств.",
  "By total: life, resistances, Evasion, DPS… as the trade site adds them up (any item with as much, however it gets it)":
    "По сумме: здоровье, сопротивления, уклонение, УВС… как их складывает торговый сайт (любой предмет с тем же итогом, откуда бы он ни брался)",
  "By modifier: the same modifiers as the item": "По свойствам: те же свойства, что у предмета",
  "Both: the total and the modifiers (fewest results)":
    "И то и другое: сумма и свойства (меньше всего результатов)",
  "The 10 cheapest (recommended)": "10 самых дешёвых (рекомендуется)",
  "The 20 cheapest": "20 самых дешёвых",
  "Each price check is one search on the trade site, plus one request per 10 prices. The site limits how many it accepts: LazyPoe2 keeps within its limits and says when to wait. For more, open the search on the trade site.":
    "Каждая проверка цены — это один поиск на торговом сайте и ещё по запросу на каждые 10 цен. Сайт ограничивает их число: LazyPoe2 не выходит за пределы и говорит, когда подождать. Чтобы увидеть больше, откройте поиск на торговом сайте.",
  "A new check while an overlay is pinned": "Новая проверка, когда оверлей закреплён",
  "Opens another overlay: the pinned one stays, to compare items (pin the new one too to keep both)":
    "Открывает ещё один оверлей: закреплённый остаётся, чтобы сравнить предметы (закрепите и новый, чтобы оставить оба)",
  "Shows the new item in the pinned overlay": "Показывает новый предмет в закреплённом оверлее",
  "Modifiers ticked at first (price check, Alt + F)":
    "Свойства, отмеченные сначала (проверка цены, Alt + F)",
  "Otherwise": "Иначе",
  "When the item has no modifier of these tiers. For example with 2 best tiers, an item with T4, T3 and T9 modifiers gets its T3 and T4 ones ticked.":
    "Если у предмета нет свойств этих тиров. Например, при 2 лучших тирах у предмета со свойствами T4, T3 и T9 отмечаются T3 и T4.",
  "Go to hideout (/hideout)": "Перейти в убежище (/hideout)",
  "Types /hideout in the game's chat and sends it. If Exiled Exchange also sends /hideout with this key, keep only one of them.":
    "Набирает /hideout в чате игры и отправляет. Если Exiled Exchange тоже отправляет /hideout этой клавишей, оставьте только одну из них.",
  "One key press or one click sends one command or one message, once: LazyPoe2 opens the game's chat, pastes the text and sends it.": "Одно нажатие или один щелчок отправляет одну команду или одно сообщение один раз: LazyPoe2 открывает чат игры, вставляет текст и отправляет его.",
  "Nothing is on by default, and each one has its own switch.": "По умолчанию ничего не включено, у каждой записи свой переключатель.",
  "Turn on the /hideout shortcut": "Включить горячую клавишу /hideout",
  "{key} is Windows' own \"{action}\" shortcut: while the game is in front, LazyPoe2 would take it from the game chat and from other tools (Exiled Exchange pastes its chat commands, like /hideout, with Ctrl + V). Pick another key.":
    "{key} — сочетание самой Windows («{action}»): пока игра на переднем плане, LazyPoe2 отбирал бы его у чата игры и других программ (Exiled Exchange вставляет команды чата, например /hideout, через Ctrl + V). Выберите другую клавишу.",
  "paste": "вставить",
  "select all": "выделить всё",
  "undo": "отменить",
  "redo": "повторить",
  "{key} is the game's own item copy, which LazyPoe2 sends itself. Pick another key.":
    "{key} — копирование предмета самой игрой, его отправляет и LazyPoe2. Выберите другую клавишу.",
  "Tip: use keys that no other overlay or tool already uses (Exiled Exchange, Path of Building…). Two programs listening to the same key can get in each other's way.":
    "Совет: берите клавиши, которые не использует другой оверлей или программа (Exiled Exchange, Path of Building…). Две программы на одной клавише могут мешать друг другу.",
  "Language and window": "Язык и окно",
  "Price check: press Alt + F on an item in game (or click the magnifier at the top of the overlay) and tick, in the overlay, what to search; then open it on the trade site. Alt + T opens the search straight in your browser. Both search in the league chosen at the top of the options.":
    "Проверка цены: нажмите Alt + F на предмете в игре (или щёлкните лупу вверху оверлея) и отметьте в оверлее, что искать; затем откройте поиск на торговом сайте. Alt + T открывает поиск сразу в браузере. Оба ищут в лиге, выбранной вверху настроек.",
  "Items searched": "Какие предметы искать",
  "Any item of the same kind (any body armour, any ring…): more results, a better idea of the price":
    "Любой предмет того же вида (любой нательный доспех, любое кольцо…): больше результатов, точнее представление о цене",
  "Only the same base (Adorned Coat…)": "Только та же основа (Украшенный кафтан…)",
  "Modifier values searched": "Какие значения свойств искать",
  "At least the item's exact value": "Не меньше точного значения предмета",
  "Close to it: from a share of the item's value": "Близкие: от доли значения предмета",
  "{percent}% of it": "{percent}% от него",
  "For example, +100 to maximum Life is searched from {value}. Small values (under 10) are always searched as they are.":
    "Например, +100 к максимуму здоровья ищется от {value}. Малые значения (меньше 10) всегда ищутся как есть.",
  "Listings": "Предложения",
  "As on the trade site. Instant Buyout: items you can buy right away, without whispering the seller.":
    "Как на торговом сайте. «Мгновенный выкуп»: предметы, которые можно купить сразу, не обращаясь к продавцу.",
  "Click a title to collapse it; drag it, use its arrows or right-click it to move it.":
    "Щёлкните заголовок, чтобы свернуть его; перетащите его, используйте стрелки или правую кнопку, чтобы переместить.",
  "Expand": "Развернуть",
  "Collapse": "Свернуть",
  "Move up": "Вверх",
  "Move down": "Вниз",
  "Move to the top": "В самый верх",
  "Move to the bottom": "В самый низ",
  "Collapse all the others": "Свернуть все остальные",
  "Expand all": "Развернуть все",
  "Copies the hovered item and shows the price check in the overlay: tick what to search, then open it on the trade site.":
    "Копирует предмет под курсором и показывает в оверлее проверку цены: отметьте, что искать, затем откройте поиск на торговом сайте.",
  "Copies the hovered item and opens its search straight on the official trade site, in your browser, with the price check's usual ticks.":
    "Копирует предмет под курсором и сразу открывает его поиск на официальном торговом сайте в браузере, с обычными отметками проверки цены.",
  "Minimize": "Свернуть",
  "Maximize": "Развернуть",
  "Close to the tray": "Закрыть в область уведомлений",
  "LazyPoe2 {version} is available.": "Доступен LazyPoe2 {version}.",
  "Install and restart": "Установить и перезапустить",
  "Hover an item in game and press it: its modifiers' tiers, what each currency can still add (click one in the bar), your rules in colour, on implicits too.":
    "Наведите курсор на предмет в игре и нажмите её: тиры его свойств, что ещё может добавить каждая валюта (щёлкните её на панели), ваши правила в цвете, в том числе для собственных свойств.",
  "The item's price on the trade site, with its search editable in the overlay. One slider lowers every minimum at once, down to 50% of the item's values. On a normal or magic item, the item level is ticked at first, and what makes the base exceptional: quality above 20% or an extra socket. A waystone is searched by its tier and what it shows (item rarity, pack size…). A unique is searched among copies in the same Corrupted state as yours at first. An unidentified unique also shows the uniques it can be, each with a button for its price. Click a line of a listing opened with the eye to sort the listings by it, highest or lowest first.": "Цена предмета на торговом сайте; поиск можно изменить прямо в оверлее. Один ползунок снижает сразу все минимумы, вплоть до 50% значений предмета. Для обычного или волшебного предмета сначала отмечен уровень предмета, а также то, что делает основу исключительной: качество выше 20% или лишнее гнездо. Путевой камень ищется по его уровню и тому, что он показывает (редкость предметов, размер групп…). Уникальный предмет сначала ищется среди экземпляров в том же состоянии «Осквернено», что и ваш. Для неопознанного уникального предмета показано и то, каким уникальным он может быть, с кнопкой цены у каждого. Щёлкните по строке лота, открытого кнопкой с глазом, чтобы отсортировать по ней предложения: сначала наибольшие или наименьшие значения.",
  "Opens the item's search on the trade site, in your browser.":
    "Открывает поиск предмета на торговом сайте в браузере.",
  "A waystone or tablet copied with the mod check: mark its modifiers brick, dangerous or wanted for your build. Its own stats, such as item rarity or revives, can be marked by their value (off by default).":
    "Путевой камень или плитка, скопированные проверкой свойств: отметьте их свойства непроходимыми, опасными или нужными для вашего билда. Его собственные показатели, например редкость предметов или возрождения, можно отмечать по значению (по умолчанию выключено).",
  "On the Runeshape tome, each rune's price, and what sellers ask for a gem when you click its label. In your Currency tab, what each stack is worth. At the Well of Souls, the tier of each option, and the whole list of modifiers of Heart of the Well. Experimental: it reads the screen (Windows OCR) and may miss or misread a line.":
    "В томе рунотворческих узоров — цена каждой руны, а по щелчку на метке камня — сколько за него просят продавцы. На вкладке валюты — стоимость каждой стопки. У Колодца душ — тир каждого варианта и полный список свойств предмета «Сердце Колодца». Экспериментально: читается экран (Windows OCR), строка может быть пропущена или прочитана неверно.",
  "Types /hideout in the game chat.": "Набирает /hideout в чате игры.",
  "Set a key in the Options": "Назначьте клавишу в настройках",
  "(no key set)": "(клавиша не назначена)",
  "Detailed help: how to use each feature": "Подробная справка: как пользоваться каждой функцией",
  "Open the options": "Открыть настройки",
  "Build profiles and backup": "Профили билдов и резервная копия",
  "Screen read (experimental)": "Чтение экрана (экспериментально)",
  "In game, hover an item and press {key}: the overlay shows its prefixes and suffixes with their tiers, its implicits, enchantments, runes and granted skills, and every modifier that can still roll.":
    "В игре наведите курсор на предмет и нажмите {key}: оверлей покажет его префиксы и суффиксы с тирами, собственные свойства, зачарования, руны и даруемые умения, а также все свойства, которые ещё могут выпасть.",
  "Click a currency in the bar on the right (Exalted, Chaos, essences, Abyssal bones…) to see what it can add or remove. Some have versions (Greater, Perfect) and omens.":
    "Щёлкните валюту на панели справа (возвышения, хаоса, сущности, кости Бездны…), чтобы увидеть, что она может добавить или удалить. У некоторых есть разновидности (большая, совершенная) и предзнаменования.",
  "Your tier rules colour the modifiers: click a modifier to mark its tiers ★ good, ⚠ fair or ⛔ low, for every item or only this item type.":
    "Ваши правила тиров окрашивают свойства: щёлкните свойство, чтобы отметить его тиры ★ хорошими, ⚠ средними или ⛔ низкими для всех предметов или только для этого типа.",
  "In the mod check, click the Reforging icon in the currency bar: only the materials your item can use show.":
    "В проверке свойств щёлкните значок перековки на панели валюты: показаны только материалы, подходящие вашему предмету.",
  "Pick Forgemark, Greater, Perfect, Upgrading or Bloodmark: the modifiers you can mark are struck through, and the lists show what reforging can turn them into.":
    "Выберите кузнечную метку (обычную, большую, совершенную, улучшающую) или кровавую: свойства, которые можно пометить, зачёркнуты, а списки показывают, во что их может превратить перековка.",
  "Hover an item and press {key}: its modifiers show as rows, the best ones already ticked.":
    "Наведите курсор на предмет и нажмите {key}: его свойства показаны строками, лучшие уже отмечены.",
  "Untick a row, move a slider or type a value, then search: the cheapest offers show in the overlay.":
    "Снимите отметку со строки, передвиньте ползунок или введите значение и начните поиск: самые дешёвые предложения появятся в оверлее.",
  "Currency, runes, essences, fragments…: their poe.ninja price with the last 7 days, and the exchange's sellers.":
    "Валюта, руны, сущности, фрагменты…: их цена на poe.ninja за последние 7 дней и продавцы на бирже.",
  "Hover an item and press {key}: the same search opens on the official trade site, in your browser.":
    "Наведите курсор на предмет и нажмите {key}: тот же поиск откроется на официальном торговом сайте в браузере.",
  "Hover a waystone or a tablet and press {key}: it opens on its map check.":
    "Наведите курсор на путевой камень или плитку и нажмите {key}: откроется проверка карты.",
  "Click a modifier to mark it ⛔ brick (your build can't run it), ⚠ dangerous or ★ wanted: the banner then tells you at a glance if the map is safe.":
    "Щёлкните свойство, чтобы отметить его ⛔ непроходимым (ваш билд не справится), ⚠ опасным или ★ нужным: баннер сразу покажет, безопасна ли карта.",
  "Options → Build profiles: one profile per character, each with its own map marks and tier rules.":
    "Настройки → Профили билдов: один профиль на персонажа, у каждого свои отметки карт и правила тиров.",
  "Options → Backup: export your settings, or only your profiles to share them with a friend. Your account name and supporter code are left out unless you choose otherwise.":
    "Настройки → Резервная копия: экспортируйте настройки или только профили, чтобы поделиться ими с другом. Имя аккаунта и код поддержки не включаются, если вы не выберете иное.",
  "Runeshape tome: open it and press {key}: each reward's price shows in a column beside the window. The prices go as soon as you press a key, click or scroll, and after 10 seconds at most. Press {key} again to read the page again.":
    "Том рунотворческих узоров: откройте его и нажмите {key}: цена каждой награды появится в столбце рядом с окном. Цены исчезают, как только вы нажмёте клавишу, щёлкнете или прокрутите, и не позднее чем через 10 секунд. Нажмите {key} ещё раз, чтобы прочитать страницу снова.",
  "Currency tab: open it and press {key}: the price of each stack shows in its cell, the tab's total above, for the tab's own slots (not the free ones at the bottom). “?” is an amount that can't be read for certain, “–” a currency without a price: neither is in the total.":
    "Вкладка валюты: откройте её и нажмите {key}: цена каждой стопки появится в её ячейке, а сумма вкладки — выше; считаются собственные ячейки вкладки (не свободные внизу). «?» — количество, которое не удаётся прочитать точно, «–» — валюта без цены: они не входят в сумму.",
  "Well of Souls: hover the item so that its name shows, then press {key}: each option's tier shows. If the item isn't recognised, hover it and press {mod}, then press {key} again.":
    "Колодец душ: наведите курсор на предмет, чтобы было видно его название, и нажмите {key}: появится тир каждого варианта. Если предмет не распознан, наведите на него курсор и нажмите {mod}, затем снова {key}.",
  "It reads the screen with Windows OCR, only when you press the key: a line may now and then be missed or misread.":
    "Экран читается через Windows OCR, только когда вы нажимаете клавишу: иногда строка может быть пропущена или прочитана неверно.",
  "The game can be in English, French or Spanish. A line that could be two modifiers, or a name that isn't certain, gets no tier or price.":
    "Игра может быть на английском, французском или испанском. Если строка подходит к двум модификаторам или название неточно, тир и цена не показываются.",
  "Press {key}: /hideout is typed in the game chat.":
    "Нажмите {key}: в чате игры набирается /hideout.",
  "It closes when you click next to it, move the mouse away (hold {keep} to keep it), press {close} or leave the game.":
    "Оверлей закрывается, если щёлкнуть рядом с ним, отвести курсор (удерживайте {keep}, чтобы он остался), нажать {close} или выйти из игры.",
  "The pin keeps it open: then move it and resize it from its edges.":
    "Булавка не даёт ему закрыться: тогда его можно перемещать и менять размер за края.",
  "The × at the top right closes it, pinned or not. Other pinned overlays stay open.":
    "× справа вверху закрывает его, закреплён он или нет. Остальные закреплённые оверлеи остаются открытыми.",
  "Every shortcut can be changed in Options → Shortcuts, with a key or a mouse button.":
    "Каждую горячую клавишу можно сменить в «Настройки → Горячие клавиши» на клавишу или кнопку мыши.",
  "Shortcuts, build profiles, item and map rules, prices, backup of your settings.":
    "Горячие клавиши, профили билдов, правила предметов и карт, цены, резервная копия настроек.",
  "How the overlay closes": "Как закрывается оверлей",
  "What LazyPoe2 does": "Что делает LazyPoe2",
  "Hover an item in Path of Exile 2 and press the mod check shortcut. The overlay closes when you click next to it, move the mouse away (hold the keep-open key or the shortcut to prevent it), click its ×, use the close shortcut, or leave the game. With the “stays open” mod check, moving the mouse away doesn't close it. Pin it to keep it open, move it and resize it.":
    "Наведите курсор на предмет в Path of Exile 2 и нажмите клавишу проверки свойств. Оверлей закрывается, если щёлкнуть рядом с ним, отвести курсор (удерживайте клавишу «не закрывать» или саму горячую клавишу, чтобы этого не случилось), нажать ×, клавишу закрытия или выйти из игры. При проверке свойств, которая «не закрывается», отвод курсора его не закрывает. Закрепите его, чтобы он оставался, перемещался и менял размер.",
  "Mod data: RePoE PoE2 {version} ({date})": "Данные свойств: RePoE PoE2 {version} ({date})",
  "Test without the game: paste item text": "Проверить без игры: вставьте текст предмета",
  "Paste the text copied with Ctrl+C": "Вставьте текст, скопированный через Ctrl+C",
  "LazyPoe2 is free. If it helps you, a small donation of any amount keeps it going, and removes this bar for good:":
    "LazyPoe2 бесплатен. Если он вам помогает, небольшое пожертвование на любую сумму поможет ему развиваться и навсегда уберёт эту панель:",
  "Donate with PayPal (any amount).": "Пожертвуйте через PayPal (любую сумму).",
  "You'll receive a personal code by e-mail, at the address of your PayPal account.":
    "Вы получите личный код по e-mail на адрес вашего аккаунта PayPal.",
  "Click \"I have a code\" and enter that e-mail and the code.":
    "Нажмите «У меня есть код» и введите этот e-mail и код.",
  "Thank you!": "Спасибо!",
  "Note on the values shown": "Примечание о показанных значениях",
  "Something went wrong": "Что-то пошло не так",
  "LazyPoe2 hit an unexpected error. The details were saved in the log. Reporting it helps fix it for everyone.":
    "В LazyPoe2 произошла непредвиденная ошибка. Подробности сохранены в журнале. Сообщение о ней поможет исправить её для всех.",
  "Report the bug": "Сообщить об ошибке",
  "The diagnostic info is copied: paste it (Ctrl + V) in the report.":
    "Данные диагностики скопированы: вставьте их (Ctrl + V) в сообщение.",
  "Couldn't copy the diagnostic info.": "Не удалось скопировать данные диагностики.",
  "LazyPoe2 is up to date.": "Установлена последняя версия LazyPoe2.",
  "Couldn't check for updates.": "Не удалось проверить обновления.",
  "The update failed. Download it from the GitHub page instead.":
    "Обновление не удалось. Скачайте его со страницы на GitHub.",
  "Unpin (other windows can cover it again)": "Открепить (другие окна снова смогут его закрывать)",
  "Pin: keep this window above the game": "Закрепить: держать это окно поверх игры",
  "New features": "Новые функции",
  "Bug fixes": "Исправления",
  "Got it": "Понятно",
  "Every update on GitHub": "Все обновления на GitHub",
  "Wealth": "Богатство",
  "Chosen in Options": "Выбрана в настройках",
  "Divine Orbs": "Божественные сферы",
  "in Divine Orbs": "в божественных сферах",
  "no divine rate": "нет курса божественной сферы",
  "per hour": "в час",
  "{n} unreadable": "не прочитано: {n}",
  "{n} without a price": "без цены: {n}",
  "not counted: {list}": "не учтено: {list}",
  "{names} (unreadable)": "{names} (не прочитано)",
  "{names} (no price)": "{names} (без цены)",
  "Show the list": "Показать список",
  "{gain} divine, {n} counters compared": "{gain} бож., сравнено счётчиков: {n}",
  "over {time} played": "за {time} игры",
  "Currency tab": "Вкладка валюты",
  "Currency tab open in the game": "В игре открыта вкладка валюты",
  "Remove {name}": "Убрать: {name}",
  "Tab name": "Название вкладки",
  "Add tab": "Добавить вкладку",
  "Sending…": "Отправка…",
  "Send /played": "Отправить /played",
  "Type /played in the game": "Наберите /played в игре",
  "(or": "(или",
  "turn on a button": "включите кнопку",
  "in Options, Chat commands)": "в разделе «Команды чата» настроек)",
  "Reading…": "Чтение…",
  "Refresh": "Обновить",
  "Played time received. Now Refresh.": "Время игры получено. Теперь нажмите «Обновить».",
  "Step 1 is only for the rate per hour.": "Шаг 1 нужен только для дохода в час.",
  "Pin this window to keep it in view.": "Закрепите это окно, чтобы оно оставалось на виду.",
  "Confirm": "Подтвердить",
  "Delete all Wealth data, in every league?": "Удалить все данные «Богатства» во всех лигах?",
  "Remove “{name}” and its history?": "Убрать «{name}» и всю историю этой вкладки?",
  "History": "История",
  "Line": "Линия",
  "Default color": "Цвет по умолчанию",
  "Wealth in divines over time": "Богатство в божественных сферах с течением времени",
  "Currency": "Валюта",
  "Quantity": "Количество",
  "Each (ex)": "За штуку (возв.)",
  "Total (div)": "Всего (бож.)",
  "Unknown": "Неизвестно",
  "No price": "Нет цены",
  "Prices: poe.ninja, {time}": "Цены: poe.ninja, {time}",
  "Export": "Экспорт",
  "Delete all…": "Удалить всё…",
  "Send /played, then Refresh.": "Отправьте /played, затем нажмите «Обновить».",
  "Type /played in the game just before Refresh.":
    "Наберите /played в игре прямо перед обновлением.",
  "Refresh twice to measure it.": "Обновите дважды, чтобы измерить.",
  "First reading of this tab.": "Первое чтение этой вкладки.",
  "No /played at the previous reading. It will show at the next one.":
    "При прошлом чтении не было /played. Доход появится при следующем.",
  "No new /played since the previous reading.": "С прошлого чтения не было нового /played.",
  "/played is from another character.": "/played от другого персонажа.",
  "No time played since the previous reading.": "С прошлого чтения вы не играли.",
  "Too little time played to measure.": "Слишком мало времени игры для измерения.",
  "No counter was readable in both readings.":
    "Ни один счётчик не удалось прочитать в обоих чтениях.",
  "The history keeps the last 600 readings of each league, on this PC only. Past that, the oldest reading of that league is removed; other leagues keep theirs.":
    "В истории хранятся последние 600 чтений каждой лиги, только на этом ПК. Сверх этого самое старое чтение лиги удаляется; другие лиги сохраняют свои.",
  "Breach: Catalysts": "Разлом: катализаторы",
  "Abyss": "Бездна",
  "Kalguuran Runes": "Калгууранские руны",
  "Ancient Augments": "Древние усилители",
  "Add another Currency tab": "Добавить ещё одну вкладку валюты",
  "Other tabs, recognised by themselves": "Другие вкладки, распознаются автоматически",
  "Refresh reads the fixed stash tab open in the game and recognises it by itself: Currency, Expedition, Breach, Abyss, Fragments, Essences, Delirium, Ritual, runes and other socketable items. Each click reads one tab, or one of its pages: the others keep their last reading, and the total adds them all.": "«Обновить» читает открытую в игре особую вкладку тайника и сама её распознаёт: валюта, Экспедиция, Разлом, Бездна, Фрагменты, Сущности, Делириум, Ритуал, руны и другие предметы для гнёзд. Каждый щелчок читает одну вкладку или одну её страницу: остальные сохраняют последнее чтение, а итог складывает их все.",
  "Read: {name}": "Прочитано: {name}",
  "Open one of these stash tabs in the game, then click Refresh.": "Откройте одну из этих вкладок тайника в игре и нажмите «Обновить».",
  "Stash tabs that can be read": "Вкладки тайника, которые можно прочитать",
  "Open the tab, or the page of it, then click Refresh once for each. One tab of each kind is kept, except for Currency.": "Откройте вкладку или её страницу и нажмите «Обновить» один раз для каждой. Хранится одна вкладка каждого вида, кроме вкладок валюты.",
  "Not yet: the Wombgifts page of Breach, the Tablets and Trials pages of Fragments.": "Пока нет: страница Wombgifts вкладки «Разлом», страницы Tablets и Trials вкладки «Фрагменты».",
  "No supported stash tab found. Open one of those listed below in the game, with nothing over it.": "Поддерживаемая вкладка тайника не найдена. Откройте в игре одну из перечисленных ниже так, чтобы её ничего не закрывало.",
  "The game is minimized. Show it with the stash tab open.": "Игра свёрнута. Разверните её с открытой вкладкой тайника.",
  "Choose the tab open in the game.": "Выберите вкладку, открытую в игре.",
  "No prices for {league} yet. Nothing was saved.":
    "Пока нет цен для лиги {league}. Ничего не сохранено.",
  "Give the tab a name.": "Назовите вкладку.",
  "A tab already has this name.": "Вкладка с таким названием уже есть.",
  "These prices are for another league.": "Это цены другой лиги.",
  "The saved Wealth data is damaged. Export it, then delete it to start again.":
    "Сохранённые данные «Богатства» повреждены. Экспортируйте их, затем удалите, чтобы начать заново.",
  "Unsupported game dimensions: the window must be 1080 to 2880 px high and wide enough (16:9, 16:10 or ultrawide), at the default UI scale.":
    "Неподдерживаемый размер игры: окно должно быть от 1080 до 2880 пикс. в высоту и достаточно широким (16:9, 16:10 или сверхширокое), с масштабом интерфейса по умолчанию.",
  "Windows can't leave LazyPoe2 out of the screen read (Windows 10 2004 or later needed).":
    "Windows не может исключить LazyPoe2 из чтения экрана (нужна Windows 10 2004 или новее).",
  "A Refresh is already running.": "Обновление уже идёт.",
  "Path of Exile 2 isn't running.": "Path of Exile 2 не запущена.",
  "The game is {height} px high: only heights from 1080 to 2880 are supported.":
    "Высота игры {height} пикс.: поддерживается только высота от 1080 до 2880.",
  "The game window can be 1080 to 2880 px high, 4K and ultrawide included. An amount that can't be read for certain, often over bright item art, is shown as unreadable and left out of the total. An empty slot counts as 0; one that isn't recognised for certain is shown as unreadable too.":
    "Окно игры может быть высотой от 1080 до 2880 пикс., включая 4K и сверхширокие экраны. Количество, которое нельзя прочитать точно (часто поверх яркого рисунка предмета), отмечается как непрочитанное и не входит в сумму. Пустая ячейка считается за 0; если она не распознана наверняка, она тоже отмечается как непрочитанная.",
  "Reading at this size ({size}) is new and still being tested: compare the counts with the game. Unreadable counters are left out of the total, so it can be too low. “Unreadable” (“Unknown” in the list) is not a wrong count.":
    "Чтение при таком размере ({size}) новое и ещё проверяется: сравните количество с игрой. Непрочитанные счётчики не входят в сумму, поэтому она может быть занижена. «Не прочитано» («Неизвестно» в списке) не означает неверное количество.",
  "Patch 1.0.1 changed the look of the game's stash tabs. LazyPoe2's reading was checked on them in a window 1440 px high, not yet at 1080: compare the counts with the game. Some empty slots are shown as unreadable.":
    "Обновление 1.0.1 изменило вид вкладок тайника. Чтение LazyPoe2 проверено на них в окне высотой 1440 пикс., но ещё не при 1080: сравните количество с игрой. Некоторые пустые ячейки отмечаются как непрочитанные.",
  "Is a count wrong? Report it on Discord with two screenshots: the full game screen with that stash tab open (PNG, not resized or cropped), and LazyPoe2's result showing the error. Also give your screen resolution and whether HDR is on. Hide the names, not the numbers.":
    "Количество неверно? Сообщите об этом в Discord с двумя снимками экрана: весь экран игры с этой открытой вкладкой (PNG, без изменения размера и обрезки) и результат LazyPoe2 с ошибкой. Укажите также разрешение экрана и включён ли HDR. Скройте имена, но не числа.",
  "You take the screenshots: LazyPoe2 sends and saves none.":
    "Снимки делаете вы сами: LazyPoe2 ничего не отправляет и не сохраняет.",
  "Nothing to capture.": "Нечего снимать.",
  "Screen capture failed.": "Не удалось снять экран.",
  "Screen capture failed: {error}": "Не удалось снять экран: {error}",
  "Nothing was copied (is the cursor over an item?). If this happens every time, close the game and Steam (or its launcher) completely, then start them again.": "Ничего не скопировано (курсор точно на предмете?). Если так происходит каждый раз, полностью закройте игру и Steam (или её лаунчер), затем запустите их снова.",
  "The game runs as administrator and LazyPoe2 doesn't: Windows keeps LazyPoe2's keys from it. Close the game and Steam (or its launcher) completely, then start them again without administrator rights.": "Игра запущена от имени администратора, а LazyPoe2 — нет: Windows не пропускает в игру нажатия LazyPoe2. Полностью закройте игру и Steam (или её лаунчер), затем запустите их снова без прав администратора.",
  "The clipboard couldn't be read ({error})": "Не удалось прочитать буфер обмена ({error})",
  "The game copied something that isn't an item's text ({count} characters)": "Игра скопировала не текст предмета (символов: {count})",
  "Text recognition failed: {error}": "Не удалось распознать текст: {error}",
  "the trade site answered {status}": "торговый сайт ответил {status}",
  "the saved login can't be used": "сохранённый вход нельзя использовать",
  "poe.ninja answered {status}": "poe.ninja ответил {status}",
  "no prices for this league": "нет цен для этой лиги",
  "The game's log can't be read: {error}": "Не удалось прочитать журнал игры: {error}",
  "saved.json can't be read ({error})": "Не удалось прочитать saved.json ({error})",
  "No file to import.": "Нет файла для импорта.",
  "Turn on the /played button in Options, Chat commands.":
    "Включите кнопку /played в настройках, раздел «Команды чата».",
  "/played is already being sent.": "/played уже отправляется.",
  "Nothing was sent.": "Ничего не отправлено.",
  "The game is minimized.": "Игра свёрнута.",
  "The game's log wasn't found.": "Журнал игры не найден.",
  "The game didn't come to the front.": "Игра не вышла на передний план.",
  "/played was sent, but the game's log shows no answer.":
    "Команда /played отправлена, но ответа в журнале игры нет.",
  "/played wasn't sent: {sent} of {n} key events sent.":
    "Команда /played не отправлена: отправлено нажатий: {sent} из {n}.",
  "/played wasn't sent: {reason}.": "Команда /played не отправлена: {reason}.",
  "the game isn't in front, nothing was typed": "игра не на переднем плане, ничего не набрано",
  "Clipboard is busy": "Буфер обмена занят",
  "Could not write the chat command to the clipboard":
    "Не удалось записать команду чата в буфер обмена",
  "Turn on the Send /played button in Wealth": "Включить кнопку «Отправить /played» в «Богатстве»",
  "This item's modifiers are hidden: these are the prices of unidentified items of the same base.": "Свойства этого предмета скрыты: это цены неопознанных предметов с той же базой.",
  "This item's modifiers are hidden: these are the prices of unidentified items of the same type, whatever their base.": "Свойства этого предмета скрыты: это цены неопознанных предметов того же типа с любой базой.",
  "Several uniques can share this base: the one you get may be worth much more, or much less.": "У нескольких уникальных предметов может быть эта база: ваш может стоить намного дороже или намного дешевле.",
  "No unidentified item like this one is listed with these filters. Remove a filter, or choose another listing type in Options → Price check.": "С этими фильтрами нет в продаже ни одного такого неопознанного предмета. Уберите фильтр или выберите другой тип объявлений в разделе «Настройки → Проверка цены».",
  "Unidentified tier minimum": "Минимальный ранг неопознанного предмета",
  "Unidentified items show a tier: only those of this tier or higher.": "На неопознанных предметах указан ранг: только предметы этого ранга или выше.",
  "An unidentified item is searched by what is known of it: its base, its rarity and Identified: No. Its modifiers stay hidden, so the prices are those of other unidentified items. A magic one is also searched from its item level. For the others you can tick it, and the tier when one shows.": "Неопознанный предмет ищется по тому, что о нём известно: база, редкость и «Опознанный: Нет». Его свойства остаются скрытыми, поэтому показаны цены других неопознанных предметов. Волшебный предмет ищется ещё и начиная с его уровня предмета. Для остальных уровень можно отметить самостоятельно, как и ранг, если он указан.",
  "From an item, a ticked modifier has the price check's slider: it sets the lowest value, over the tier's range. For a filter on the left, click the item's value beside its name first. Moving a slider searches nothing; min and max still take any value.": "Если поиск начат с предмета, у отмеченного свойства есть тот же ползунок, что и в проверке цены: он задаёт наименьшее значение в пределах ранга. Для фильтра слева сначала нажмите на значение предмета рядом с названием. Перемещение ползунка ничего не ищет; в поля мин. и макс. по-прежнему можно ввести любое значение.",
  "Item level minimum": "Минимальный уровень предмета",
  "For crafting bases, enable Item level minimum to exclude lower-level items.":
    "Для основ под крафт включите «Минимальный уровень предмета», чтобы исключить предметы более низкого уровня.",
  "Enter a whole item level from 1 to 100; no item level filter is applied.":
    "Введите целый уровень предмета от 1 до 100; фильтр по уровню предмета не применяется.",
  "Payment currency": "Валюта оплаты",
  "Any currency": "Любая валюта",
  "Exalted or Divine": "Возвышения или божественные",
  "Show only listings sold for the currency you choose. Press Search prices to apply a change.":
    "Показывать только предложения за выбранную валюту. Чтобы применить изменение, нажмите «Найти цены».",
  "Tick the currencies to hide from the prices shown here:":
    "Отметьте валюты, которые нужно скрыть из показанных здесь цен:",
  "Hidden currencies are left out of the first 30 listings at most, so fewer prices may show. The Trade site button only applies the payment currency.":
    "Скрытые валюты исключаются из первых 30 предложений (не больше), поэтому цен может быть показано меньше. Кнопка «Торговый сайт» учитывает только валюту оплаты.",
  "Small counter templates require a 1080p image.":
    "Для чтения мелких счётчиков нужно изображение 1080p.",
  "Sort by this column": "Сортировать по этому столбцу",
  "Copies the hovered item and opens every filter of the trade site, filled from it; with no item under the cursor, an empty search. Nothing is searched until you press Search. Not set by default: the button in the price check does the same.":
    "Копирует предмет под курсором и открывает все фильтры торгового сайта, заполненные по нему; без предмета под курсором — пустой поиск. Ничего не ищется, пока вы не нажмёте «Искать». По умолчанию клавиша не назначена: то же делает кнопка в проверке цены.",
  "Beta: translated by AI. The developer doesn't speak this language, so mistakes are likely. Please report them!":
    "Бета: переведено ИИ. Разработчик не говорит на этом языке, поэтому ошибки вероятны. Пожалуйста, сообщайте о них!",
  "Report on GitHub": "Сообщить на GitHub",
  "Report on Discord": "Сообщить в Discord",
  "With the game in Russian, LazyPoe2 can't read the texts on screen yet (Well of Souls, Runeshape tome), nor the time given by /played. The Currency tab's counters don't depend on the language.":
    "Если игра на русском, LazyPoe2 пока не может прочитать тексты с экрана (Колодец душ, том рунотворческих узоров) и время из /played. Счётчики вкладки валюты от языка не зависят.",
  "With the game in Korean, LazyPoe2 can't read the texts on screen yet (Well of Souls, Runeshape tome), nor the time given by /played. The Currency tab's counters don't depend on the language.":
    "Если игра на корейском, LazyPoe2 пока не может прочитать тексты с экрана (Колодец душ, том рунотворческих узоров) и время из /played. Счётчики вкладки валюты от языка не зависят.",
  "With the game in Traditional Chinese, LazyPoe2 can't read the texts on screen yet (Well of Souls, Runeshape tome), nor the time given by /played. The Currency tab's counters don't depend on the language.":
    "Если игра на традиционном китайском, LazyPoe2 пока не может прочитать тексты с экрана (Колодец душ, том рунотворческих узоров) и время из /played. Счётчики вкладки валюты от языка не зависят.",
  "Named Skill/Support rewards may have no poe.ninja economy quote. Their level, quality and sockets affect trade prices. Copy the obtained gem and use Price check for a matching trade search; no trade searches are sent automatically for OCR reward rows.":
    "У наград с названным умением или камнем поддержки может не быть цены на poe.ninja. Их уровень, качество и гнёзда влияют на цену. Скопируйте полученный камень и воспользуйтесь проверкой цены, чтобы найти такой же; для строк наград, прочитанных с экрана, поиск на торговом сайте сам не отправляется.",
  "On the game's Currency tab: the price of each stack in its cell, and the total.":
    "На вкладке валюты в игре: цена каждой стопки в её ячейке и сумма.",
  "Each screen read needs its own key press. The labels hide as soon as you press a key, click or scroll, when you leave the game, and after 10 seconds at most. Press the shortcut again to read the page again.":
    "Каждое чтение экрана требует отдельного нажатия. Цены исчезают, как только вы нажмёте клавишу, щёлкнете или прокрутите, при выходе из игры и не позднее чем через 10 секунд. Нажмите горячую клавишу ещё раз, чтобы прочитать страницу снова.",
  "{n} fetched listings had no usable price and were omitted.":
    "Полученных предложений без пригодной цены: {n}, они пропущены.",
  "{shown} shown · {hidden} currency-excluded · {fetched} IDs fetched. Filtered market total unavailable; bounded results may be partial.":
    "Показано: {shown} · скрыто из-за валюты: {hidden} · получено: {fetched}. Общее число предложений с этим фильтром неизвестно; результат может быть неполным.",
  "Quality, sockets and augments — simulated effects and limits":
    "Качество, гнёзда и усилители — смоделированные эффекты и ограничения",
  "Definitions include legacy items; availability depends on your league. A missing price does not establish removal.":
    "Среди описаний есть и старые предметы; доступность зависит от вашей лиги. Отсутствие цены не доказывает, что предмет убран из игры.",
  "Crafting material": "Материал для крафта",
  "Item skill levels and bases": "Уровни умений предмета и основы",
  "Kalguuran gem levels": "Уровни калгууранских камней",
  "Specialised and destructive previews": "Особый и разрушающий крафт",
  "Gem sockets and quality": "Гнёзда и качество камней",
  "Vaal quality infusers": "Нагнетатели качества ваал",
  "Sockets and tablets": "Гнёзда и плитки",
  "Catalysts": "Катализаторы",
  "Augments": "Усилители",
  "Simulation assumptions — never read from the game":
    "Допущения симуляции — они никогда не читаются из игры",
  "Socket limit": "Предел гнёзд",
  "Empty sockets": "Пустые гнёзда",
  "Assume item restrictions and character-wide augment limits allow this insertion":
    "Считать, что ограничения предмета и персонажа на усилители позволяют эту вставку",
  "Assume the required Anvil recipe is unlocked": "Считать, что нужный рецепт наковальни открыт",
  "These inputs only change the preview. They do not change your item or send an action to the game.":
    "Эти поля меняют только предпросмотр. Они не меняют ваш предмет и ничего не отправляют в игру.",
  "Eligible": "Подходит",
  "Not eligible": "Не подходит",
  "Conditional: required state is not in this copy":
    "При условии: нужного состояния нет в этой копии",
  "Recipe: {list}": "Рецепт: {list}",
  "Total per use: {cost}": "Всего за применение: {cost}",
  "unavailable — price missing": "недоступно — нет цены",
  "The previous catalyst quality type is replaced; it is not stacked.":
    "Прежний тип качества от катализатора заменяется, а не складывается с новым.",
  "LazyPoe2 doesn't know this item's base type, so no search was sent.":
    "LazyPoe2 не знает основу этого предмета, поэтому поиск не отправлен.",
  "Crafting isn't shown for relics.": "Крафт для реликвий не показывается.",
  "Mirrored or Sanctified items cannot be modified.":
    "Отражённые и освящённые предметы нельзя изменить.",
  "Requires an uncorrupted identified Kalguuran Skill Gem.":
    "Нужен неосквернённый опознанный калгууранский камень умения.",
  "Upgrades a Kalguuran Skill Gem to Level {level}.":
    "Повышает калгууранский камень умения до уровня {level}.",
  "An unaugmented current gem level is not established. One selected Flux per use; no numeric skill effects are inferred.":
    "Текущий уровень камня без усилений не установлен. Один выбранный расплав за применение; числовые эффекты умения не выводятся.",
  "The gem is already at or above the Flux target level.":
    "Камень уже достиг целевого уровня расплава или выше.",
  "Kalguuran gem level: {from} → {to}.": "Уровень калгууранского камня: {from} → {to}.",
  "One selected Flux. Support sockets and quality are preserved; skill-specific stat changes are not recalculated.":
    "Один выбранный расплав. Гнёзда поддержки и качество сохраняются; показатели самого умения не пересчитываются.",
  "Requires modifiable equipment with granted skills, not a loose gem.":
    "Нужен изменяемый предмет экипировки, дарующий умения, а не отдельный камень.",
  "Upgrades the skills granted by an item to Level 20.":
    "Повышает умения, дарованные предметом, до уровня 20.",
  "Granted skill identities and levels were not recognised in this copy. One Perfect Flux per use.":
    "Дарованные умения и их уровни не распознаны в этой копии. Один совершенный расплав за применение.",
  "No recognised granted skill is below Level 20.":
    "Ни одно распознанное дарованное умение не ниже уровня 20.",
  "Upgrades inherent skills to Level 20.": "Повышает собственные умения до уровня 20.",
  "The copied levels include an augmented/above-20 value; base and added skill levels cannot be separated safely.":
    "Среди скопированных уровней есть усиленный или выше 20: надёжно отделить исходный уровень умения от добавленного нельзя.",
  "{skill}: Level {level} → 20": "{skill}: уровень {level} → 20",
  "One Perfect Flux. Skill-specific numeric effects are not recalculated.":
    "Один совершенный расплав. Числовые эффекты самого умения не пересчитываются.",
  "Corrupted items cannot be Runeforged.": "Осквернённые предметы нельзя сделать руннокованными.",
  "Transforms the equipment base at the Verisium Anvil.":
    "Превращает основу предмета на веризиевой наковальне.",
  "No single verified recipe matches this base. Unique upgrades, special materials and bench state are not inferred.":
    "Для этой основы нет единственного проверенного рецепта. Улучшения уникальных предметов, особые материалы и состояние наковальни не выводятся.",
  "Copied item class does not match this base transformation.":
    "Класс скопированного предмета не соответствует этому превращению основы.",
  "Verified transformation: {from} → {to}.": "Проверенное превращение: {from} → {to}.",
  "The listed materials are the verified recipe cost. Bench unlock is only an entered assumption. Final values with local modifiers/quality and random unique variants are not recalculated or asserted.":
    "Указанные материалы — проверенная стоимость рецепта. Открыт ли он на наковальне — лишь введённое допущение. Итоговые значения с местными свойствами и качеством, а также случайные варианты уникальных предметов не пересчитываются и не утверждаются.",
  "Requires a copied Skill Gem, not a support, uncut gem or granted skill.":
    "Нужен скопированный камень умения, а не камень поддержки, неогранённый камень или дарованное умение.",
  "Corrupted gems cannot use this currency.": "К осквернённым камням эту валюту применить нельзя.",
  "Gem quality is already at or above 20%.": "Качество камня уже 20% или выше.",
  "Gem quality: {from}% → {to}%.": "Качество камня: {from}% → {to}%.",
  "One Gemcutter's Prism. This does not recalculate the skill-specific quality bonus.":
    "Одна призма камнереза. Бонус качества самого умения не пересчитывается.",
  "Sets the Skill Gem to {count} Support Gem Sockets.":
    "Задаёт число гнёзд поддержки камня умения: {count}.",
  "Current support socket count is not present in this copy. One orb per use.":
    "Текущего числа гнёзд поддержки нет в этой копии. Одна сфера за применение.",
  "This gem already has at least the target number of support sockets.":
    "У этого камня уже не меньше гнёзд поддержки, чем даёт эта сфера.",
  "Support Gem Sockets: {from} → {to}.": "Гнёзда поддержки: {from} → {to}.",
  "One selected Jeweller's Orb; support sockets are distinct from equipment Augment Sockets.":
    "Одна выбранная сфера златокузнеца; гнёзда поддержки — не то же, что гнёзда для усилителей на экипировке.",
  "This item is already Corrupted.": "Этот предмет уже осквернён.",
  "This Infuser targets a different item class.":
    "Этот нагнетатель предназначен для другого класса предметов.",
  "Raises quality beyond maximum, with a chance of Corrupting the item.":
    "Повышает качество сверх максимума, но может осквернить предмет.",
  "Copied quality and maximum quality must be established; one Infuser per use.":
    "Качество и максимальное качество должны быть известны из копии; один нагнетатель за применение.",
  "Infusers require quality at or above maximum quality.":
    "Для нагнетателей нужно максимальное качество или выше.",
  "The additional 10% quality ceiling is reached.":
    "Дополнительный предел качества в 10% достигнут.",
  "Quality improves above {from}%, up to {to}%; the item may become Corrupted.":
    "Качество растёт выше {from}%, до {to}%; предмет может стать осквернённым.",
  "One Infuser. This is a conservative possible range, not a per-use roll table. Quality increment and corruption probabilities are not asserted.":
    "Один нагнетатель. Это осторожный возможный диапазон, а не таблица результатов одного применения. Прирост качества и шанс осквернения не утверждаются.",
  "Corrupted items cannot receive catalyst quality.":
    "Осквернённым предметам нельзя добавить качество катализатором.",
  "Item class is unknown.": "Класс предмета неизвестен.",
  "This catalyst targets a different item class.":
    "Этот катализатор предназначен для другого класса предметов.",
  "This quality type is already at its maximum.": "Этот тип качества уже на максимуме.",
  "One catalyst per use.": "Один катализатор за применение.",
  "Other quality types are replaced, not added together.":
    "Другие типы качества заменяются, а не складываются.",
  "Maximum quality is not established for this copy.":
    "Максимальное качество для этой копии не установлено.",
  "LazyPoe2 doesn't recognise the copied item's quality type in this language, so it can't tell whether this catalyst adds to it or replaces it: enter the quality you see in the game after it.":
    "LazyPoe2 не распознаёт на этом языке тип качества скопированного предмета и поэтому не может сказать, добавит ли к нему катализатор или заменит его: введите качество, которое увидите в игре после применения.",
  "Maximum quality: {quality}%.": "Максимальное качество: {quality}%.",
  "Exact per-use increase and numerical modifier recalculation are not modelled.":
    "Точный прирост за применение и пересчёт значений свойств не моделируются.",
  "This tablet is already Corrupted.": "Эта плитка уже осквернена.",
  "Ancient Infuser targets a Tablet, not equipment sockets.":
    "Древний нагнетатель применяется к плитке, а не к гнёздам экипировки.",
  "Modifies the Tablet unpredictably and Corrupts it.":
    "Непредсказуемо изменяет плитку и оскверняет её.",
  "One Ancient Infuser. Exact random outcome and weights are unavailable; this operation is only a preview.":
    "Один древний нагнетатель. Точный случайный результат и веса недоступны; это лишь предпросмотр.",
  "Corrupted items cannot receive an Artificer's Orb.":
    "К осквернённым предметам нельзя применить сферу астромантии.",
  "This item class cannot receive this socket currency.":
    "Этот класс предметов не принимает эту валюту для гнёзд.",
  "This item cannot gain Augment Sockets.": "Этот предмет не может получить гнёзда для усилителей.",
  "The assumed socket limit is already reached.": "Предполагаемый предел гнёзд уже достигнут.",
  "Under the usual limit for this type of item: {from} → {to} Augment Sockets.":
    "При обычном пределе для этого типа предметов: {from} → {to} гнёзд для усилителей.",
  "Consumes one Artificer's Orb in the simulation. The limit comes from player guides, not from the game: an Exceptional item may have one more.":
    "В симуляции тратится одна сфера астромантии. Предел взят из руководств игроков, а не из игры: у исключительного предмета может быть на одно больше.",
  "It already has the usual number of Augment Sockets for this type of item, from player guides. An Exceptional item may have one more: change the limit if yours can.":
    "У него уже обычное число гнёзд для усилителей для этого типа предметов, по руководствам игроков. У исключительного предмета может быть на одно больше: измените предел, если это ваш случай.",
  "Filled in with the usual limit for this type of item, from player guides. An Exceptional item may have one more: change it if yours does.":
    "Подставлен обычный предел для этого типа предметов, по руководствам игроков. У исключительного предмета может быть на одно больше: измените его, если это ваш случай.",
  "No limit is established for this item, so nothing is filled in: enter it if you know it.":
    "Для этого предмета предел не установлен, поэтому ничего не подставлено: введите его, если знаете.",
  "Under the entered socket-limit assumption: {from} → {to} Augment Sockets.":
    "При введённом пределе гнёзд: {from} → {to} гнёзд для усилителей.",
  "Consumes one Artificer's Orb in the simulation. The base/unique limit is a user-entered assumption, not a value read from the game.":
    "В симуляции тратится одна сфера астромантии. Предел основы или уникального предмета — введённое вами допущение, а не значение из игры.",
  "Adds one Augment Socket if the item's socket limit allows it.":
    "Добавляет одно гнездо для усилителя, если предел гнёзд предмета это позволяет.",
  "unknown": "неизвестно",
  "The current base/unique socket limit is not established; no guaranteed new socket count is asserted.":
    "Текущий предел гнёзд этой основы или уникального предмета не установлен; новое число гнёзд не утверждается.",
  "One Artificer's Orb per use.": "Одна сфера астромантии за применение.",
  "No verified crafting definition is available.": "Проверенного описания этого крафта нет.",
  "Augment insertion requires a known equipment class.":
    "Чтобы вставить усилитель, нужен известный класс экипировки.",
  "No target-specific effect has been verified for this item class.":
    "Для этого класса предметов нет проверенного эффекта.",
  "This item has no Augment Socket.": "У этого предмета нет гнёзд для усилителей.",
  "The assumed empty-socket count is inconsistent with the copied socket count.":
    "Предполагаемое число пустых гнёзд не согласуется со скопированным числом гнёзд.",
  "Under the entered assumptions: consumes one empty socket and one augment. Existing augment effects are preserved. Socket-Bound/character limits were supplied as checked assumptions; Bonded effects and numeric recomputation are not automatically applied.":
    "При введённых допущениях: тратятся одно пустое гнездо и один усилитель. Эффекты имеющихся усилителей сохраняются. Ограничения привязки к гнезду и персонажа взяты из отмеченных допущений; связанные эффекты и пересчёт чисел сами не применяются.",
  "One augment per insertion. Copied S markers do not establish empty slots, installed identities, Socket-Bound state or character-wide limits. Insertion/replacement eligibility and removal of old effects remain conditional. Bonded effects are not included automatically.":
    "Один усилитель за вставку. Скопированные отметки S не говорят о том, какие гнёзда пусты, что вставлено, привязано ли оно к гнезду и каковы ограничения персонажа. Возможность вставки или замены и потеря старых эффектов остаются под условием. Связанные эффекты сами не включаются.",
  "One selected currency per use. Random result, tier changes and weights are not predicted. Preview only; the copied item is not changed.":
    "Одна выбранная валюта за применение. Случайный результат, смена тиров и веса не предсказываются. Только предпросмотр: скопированный предмет не меняется.",
  "This preview does not permit modifying a Mirrored or Sanctified item.":
    "Этот предпросмотр не позволяет изменять отражённый или освящённый предмет.",
  "Resistance Flux requires an uncorrupted Magic or Rare item.":
    "Для расплава сопротивления нужен неосквернённый волшебный или редкий предмет.",
  "Modifier {index}: {from} Resistance → equivalent {to} Resistance":
    "Свойство {index}: сопротивление ({from}) → равноценное сопротивление ({to})",
  "Transforms an eligible resistance modifier to {type} Resistance.":
    "Превращает подходящее свойство сопротивления в сопротивление этого типа: {type}.",
  "One Flux per use. One eligible modifier is selected randomly. Exact equivalence, duplicate-group eligibility, output range and weights remain unestablished; numeric rolls are not copied blindly (Chaos can have different ranges).":
    "Один расплав за применение. Случайно выбирается одно подходящее свойство. Точное соответствие, повтор семейства, диапазон результата и веса не установлены; значения не переносятся вслепую (у хаоса могут быть другие диапазоны).",
  "Requires a Corrupted target.": "Нужна осквернённая цель.",
  "Wrong target: corrupted Skill Gem versus corrupted equipment/jewel.":
    "Цель не та: осквернённый камень умения вместо осквернённой экипировки или самоцвета, либо наоборот.",
  "Possible branches: the target is modified unpredictably, or it is destroyed.":
    "Возможные исходы: цель непредсказуемо изменяется или уничтожается.",
  "Requires a Unique equipment item or jewel.": "Нужен уникальный предмет экипировки или самоцвет.",
  "A Corrupted Vaal Unique can replace up to two modifiers; other Uniques become a Corrupted Unique of the same item class.":
    "У осквернённого уникального предмета ваал может замениться до двух свойств; другие уникальные становятся осквернённым уникальным предметом того же класса.",
  "Vaal-Unique culture identity is not present in the clipboard model; the applicable branch cannot be established.":
    "Скопированный текст не говорит, относится ли уникальный предмет к ваал: какой из исходов применим, установить нельзя.",
  "Requires Corrupted Rare Jewellery.": "Нужна осквернённая редкая бижутерия.",
  "Adds a kill-threshold stage. On completion a random modifier is downgraded and other numeric modifier values improve.":
    "Добавляет этап с числом убийств. По его завершении случайное свойство ухудшается, а значения других числовых свойств улучшаются.",
  "Existing Siphoner/kill progress is not established; no immediate removal or numeric upgrade is asserted.":
    "Имеющийся поглотитель и счёт убийств не установлены; ни немедленное удаление, ни числовое улучшение не утверждаются.",
  "Requires a Corrupted Rare item of this sacrifice currency's target class.":
    "Нужен осквернённый редкий предмет того класса, для которого предназначена эта жертвенная валюта.",
  "Upgrades an eligible Corruption Enchantment and removes one random modifier.":
    "Улучшает подходящее зачарование от осквернения и удаляет одно случайное свойство.",
  "Enchantment identity, upgrade ceiling and removable-mod eligibility are not established; this is not an assertion that the copied item can use it.":
    "Само зачарование, предел улучшения и удаляемые свойства не установлены; это не утверждает, что скопированный предмет подходит.",
  "Requires non-Unique, uncorrupted equipment.": "Нужна неуникальная неосквернённая экипировка.",
  "Creates a separate Mirrored copy; the original stays unchanged. The copy cannot use ordinary modification currencies.":
    "Создаёт отдельную отражённую копию; оригинал не меняется. К копии нельзя применять обычную валюту изменения.",
  "One Mirror. Installed non-Socket-Bound augments are not copied. Copied socket markers do not establish retained Socket-Bound identities; a complete output item is not fabricated.":
    "Одно зеркало. Вставленные усилители, не привязанные к гнезду, не копируются. По скопированным отметкам гнёзд нельзя узнать, что осталось привязанным; полный итоговый предмет не придумывается.",
  "An unmodifiable Corrupted item is not a supported Lock target.":
    "Осквернённый предмет, который нельзя изменить, не подходит для Пряди Хинекоры.",
  "Enables an in-game preview of the next currency result; any modification removes that ability.":
    "Позволяет увидеть в игре результат следующей валюты; любое изменение убирает эту возможность.",
  "One Lock. The game-only future random result and existing Lock state are unavailable from this copy, so this app cannot reveal or calculate that result.":
    "Одна Прядь Хинекоры. Будущий случайный результат и наличие Пряди известны только игре, поэтому приложение не может его раскрыть или вычислить.",
  "Requires equipment containing augments.": "Нужна экипировка с усилителями.",
  "No Augment Socket on this item.": "На этом предмете нет гнёзд для усилителей.",
  "Destroys the equipment and returns only non-Socket-Bound installed augments.":
    "Уничтожает экипировку и возвращает только вставленные усилители, не привязанные к гнезду.",
  "One Extraction Orb. Installed identities/Socket-Bound state are not in the copied S markers, so no recoverable list or value is guessed.":
    "Одна сфера извлечения. Скопированные отметки S не говорят, что вставлено и привязано ли оно к гнезду, поэтому ни список, ни стоимость не угадываются.",
  "Requires an identified Soul Core; other Augment types are not inferred to be Soul Cores.":
    "Нужно опознанное ядро душ; другие типы усилителей не считаются ядрами душ.",
  "Possible branches: the Soul Core changes unpredictably, or is destroyed.":
    "Возможные исходы: ядро душ непредсказуемо изменяется или уничтожается.",
  "Fire": "Огонь",
  "Cold": "Холод",
  "Lightning": "Молния",
  "Adds quality that enhances Life modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства здоровья на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Mana modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства маны на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Armour, Evasion and Energy Shield modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства брони, уклонения и энергетического щита на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Physical modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства физического урона на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Fire modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства огня на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Cold modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства холода на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Lightning modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства молнии на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Chaos modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства хаоса на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Attack modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства атак на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Caster modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства чар на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Speed modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства скорости на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Attribute modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства характеристик на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Minion modifiers on a ring or amulet Replaces other quality types":
    "Добавляет качество, усиливающее свойства приспешников на кольце или амулете Заменяет другие типы качества",
  "Adds quality that enhances Life modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства здоровья на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Mana modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства маны на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Armour, Evasion and Energy Shield modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства брони, уклонения и энергетического щита на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Physical modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства физического урона на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Fire modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства огня на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Cold modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства холода на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Lightning modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства молнии на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Chaos modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства хаоса на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Attack modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства атак на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Caster modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства чар на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Speed modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства скорости на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Attribute modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства характеристик на самоцвете Заменяет другие типы качества",
  "Adds quality that enhances Minion modifiers on a jewel Replaces other quality types":
    "Добавляет качество, усиливающее свойства приспешников на самоцвете Заменяет другие типы качества",
  "Copied sockets: {count}. The current base/unique socket limit is not established; no guaranteed new socket count is asserted. One Artificer's Orb per use.":
    "Скопировано гнёзд: {count}. Текущий предел гнёзд этой основы или уникального предмета не установлен; новое число гнёзд не утверждается. Одна сфера астромантии за применение.",
  "Martial Weapon": "Воинское оружие",
  "Caster Weapon": "Чародейское оружие",
  "Wand or Staff": "Жезл или посох",
  "Helmets": "Шлемы",
  "Body Armours": "Нательные доспехи",
  "Gloves": "Перчатки",
  "Boots": "Сапоги",
  "Shields": "Щиты",
  "Sceptres": "Скипетры",
  "Wands": "Жезлы",
  "Staves": "Посохи",
  "Quarterstaves": "Боевые посохи",
  "Bows": "Луки",
  "Crossbows": "Самострелы",
  "Spears": "Копья",
  "Talismans": "Талисманы",
  "Daggers": "Кинжалы",
  "Bucklers": "Баклеры",
  "A Desecrated modifier can't be fractured.": "Очернённое свойство нельзя расколоть.",
  "A gem has no prefixes or suffixes: only the gem methods apply.":
    "У камня нет префиксов и суффиксов: применимы только методы для камней.",
  "A shard isn't used on an item: a full stack turns into its orb.":
    "Осколок не применяют к предмету: полная стопка превращается в свою сферу.",
  "A simulation on a copy of the item: nothing is done in the game. You choose the result of each step.":
    "Симуляция на копии предмета: в игре ничего не делается. Результат каждого шага выбираете вы.",
  "A support gem, socketed into a skill gem in the game: it doesn't change the item shown here.":
    "Камень поддержки, который в игре вставляют в камень умения: показанный здесь предмет он не меняет.",
  "A Vaal Orb can corrupt a gem too, but its results on gems aren't in LazyPoe2's data: it can't be simulated.":
    "Сфера ваал может осквернить и камень, но её результатов для камней нет в данных LazyPoe2: симуляция невозможна.",
  "Instilling": "Зачарование эмоциями",
  "Three Liquid Emotions, placed in order, instil an amulet with a passive skill.":
    "Три жидкие эмоции, расположенные по порядку, зачаровывают амулет пассивным умением.",
  "Done at the Withered Willow in the game. A passive skill you have already allocated yourself doesn't count a second time.":
    "В игре это делают у «The Withered Willow». Пассивное умение, которое вы уже взяли сами, второй раз не считается.",
  "A Corrupted amulet can't be instilled, according to three player guides. LazyPoe2 found no official text stating it.":
    "Осквернённый амулет нельзя зачаровать, согласно трём руководствам игроков. Официального текста об этом LazyPoe2 не нашёл.",
  "A Mirrored or Sanctified amulet can't be instilled, according to a recent player guide. LazyPoe2 found no official text stating it.":
    "Отражённый или освящённый амулет нельзя зачаровать, согласно недавнему руководству игроков. Официального текста об этом LazyPoe2 не нашёл.",
  "Only amulets can be instilled, and Raven-Touched items: this copy doesn't say it is one.":
    "Зачаровать можно только амулеты и предметы с «Касанием ворона»: в этой копии его нет.",
  "Not established: LazyPoe2 found no official text saying whether a Corrupted, Mirrored, Sanctified or unidentified item can still be instilled. The simulation lets you try it: check in the game before spending anything.":
    "Не установлено: LazyPoe2 не нашёл официального текста о том, можно ли зачаровать осквернённый, отражённый, освящённый или неопознанный предмет. Симуляция позволяет попробовать: проверьте в игре, прежде чем что-то тратить.",
  "Alone, it only changes jewels. On this item, three emotions instil a passive skill: see Instilling.":
    "Сама по себе она меняет только самоцветы. На этом предмете три эмоции зачаровывают пассивное умение: см. «Зачарование эмоциями».",
  "Deduced, not confirmed: an item has one instilled passive skill unless it says it can have more, so the new one takes the place of the old one here. LazyPoe2 found no official text stating it.":
    "Вывод, а не подтверждённый факт: у предмета одно зачарованное пассивное умение, если на нём не сказано, что их может быть больше, поэтому здесь новое заменяет старое. Официального текста об этом LazyPoe2 не нашёл.",
  "Emotions, in order: {first}, {second}, {third}": "Эмоции по порядку: {first}, {second}, {third}",
  "This passive skill is already instilled on the item.":
    "Это пассивное умение уже зачаровано на предмете.",
  "Which instilled passive skill does it replace?":
    "Какое зачарованное пассивное умение оно заменяет?",
  "Instilling (amulets)": "Зачарование эмоциями (амулеты)",
  "Instilled now": "Зачаровано сейчас",
  "Not in LazyPoe2's data: its effect and its emotions aren't known.":
    "Нет в данных LazyPoe2: ни эффект, ни эмоции неизвестны.",
  "Several passive skills have this name: the item doesn't say which one it has.":
    "Это название есть у нескольких пассивных умений: на предмете не сказано, какое именно.",
  "Which passive skill is instilled?": "Какое пассивное умение зачаровано?",
  "Search a passive skill, by name or effect…": "Найти пассивное умение по названию или эффекту…",
  "Or place the emotions, in order, to see what they give: the order matters.":
    "Или расположите эмоции по порядку и посмотрите, что они дают: порядок важен.",
  "Click to take it out": "Щёлкните, чтобы убрать",
  "empty": "пусто",
  "No passive skill takes these three emotions in this order. In another order, they give:":
    "Ни одно пассивное умение не требует этих трёх эмоций в таком порядке. В другом порядке они дают:",
  "No passive skill takes these three emotions, in any order.":
    "Ни одно пассивное умение не требует этих трёх эмоций, в каком угодно порядке.",
  "{n} passive skills of {total}": "Пассивных умений: {n} из {total}",
  "Not on the passive tree": "Нет на дереве пассивных умений",
  "Already on the item": "Уже на предмете",
  "Other order": "Другой порядок",
  "Show {n} more": "Показать ещё {n}",
  "Recipes: GGG's own passive tree data {version}, of {date}. The game's text sets no condition on the amulet's rarity.":
    "Рецепты: собственные данные GGG о дереве пассивных умений {version}, от {date}. Текст игры не ставит условий по редкости амулета.",
  "Not established for this item": "Не установлено для этого предмета",
  "An amulet: open Instilling, search a passive skill by name or effect, or place three Liquid Emotions in order to see what they give. Its emotions and their total price are shown, then Add this step puts it on the simulated amulet, in the place of the one already there.":
    "Амулет: откройте «Зачарование эмоциями», найдите пассивное умение по названию или эффекту либо расположите три жидкие эмоции по порядку, чтобы увидеть, что они дают. Показаны его эмоции и их общая цена; «Добавить этот шаг» помещает его на симулированный амулет вместо того, что уже есть.",
  "Add this step": "Добавить этот шаг",
  "Added": "Добавлено",
  "Added: {mod}": "Добавлено: {mod}",
  "Advanced Crafting": "Расширенный крафт",
  "Advanced Crafting: every crafting method, simulated on this item":
    "Расширенный крафт: все методы крафта, смоделированные на этом предмете",
  "All methods": "Все методы",
  "Alloys": "Сплавы",
  "Already at its best tier.": "Уже на лучшем тире.",
  "Amulets": "Амулеты",
  "Another modifier of the same family as the result would stay on the item.":
    "На предмете осталось бы другое свойство того же семейства, что и результат.",
  "Armour pieces": "Доспехи",
  "Augment Sockets: {n}": "Гнёзда для усилителей: {n}",
  "Basic orbs": "Основные сферы",
  "Belts": "Пояса",
  "Click each modifier to remove: one material for each":
    "Щёлкните каждое удаляемое свойство: по одному материалу на каждое",
  "Click the modifier that gets fractured": "Щёлкните свойство, которое раскалывается",
  "Click the modifier to remove": "Щёлкните удаляемое свойство",
  "Click the modifier to upgrade by one tier": "Щёлкните свойство, которое повышается на один тир",
  "Click the suffix to remove: the Bloodmark takes its place":
    "Щёлкните удаляемый суффикс: его место займёт кровавая метка",
  "Click the tier obtained. T1 is the best.": "Щёлкните полученный тир. T1 — лучший.",
  "Method 1 needs a Normal, Magic or Rare item that can become Rare, on a base LazyPoe2 knows.":
    "Для метода 1 нужен обычный, волшебный или редкий предмет, который может стать редким, на основе, известной LazyPoe2.",
  "Choose BIG MOD 1 and BIG MOD 2: the others are optional.":
    "Выберите BIG MOD 1 и BIG MOD 2: остальные необязательны.",
  "{slot}: a Perfect Orb of Augmentation only gives level {min} or more, so never {tiers}.":
    "{slot}: совершенная сфера усиления даёт только уровень {min} или выше, а значит, никогда не даст {tiers}.",
  "{slot}: a Perfect Orb of Augmentation only gives level {min} or more, so none of the tiers accepted. The plan uses a lower orb.":
    "{slot}: совершенная сфера усиления даёт только уровень {min} или выше, то есть ни одного из принятых тиров. План использует сферу попроще.",
  "{slot}: Perfect Regal, Exalted and Chaos Orbs only give level {min} or more, so never {tiers}.":
    "{slot}: совершенные сферы царей, возвышения и хаоса дают только уровень {min} или выше, а значит, никогда не дадут {tiers}.",
  "{slot}: Perfect Regal, Exalted and Chaos Orbs only give level {min} or more, so none of the tiers accepted. The plan uses lower orbs.":
    "{slot}: совершенные сферы царей, возвышения и хаоса дают только уровень {min} или выше, то есть ни одного из принятых тиров. План использует сферы попроще.",
  "Which modifier goes when several share the lowest level isn't confirmed: LazyPoe2 counts it as random.":
    "Какое свойство уходит, когда самый низкий уровень у нескольких, не подтверждено: LazyPoe2 считает это случайным.",
  "Not confirmed: that Omen of Whittling and an Erasure omen work together. LazyPoe2 combines both texts: the lowest level modifier of that side.":
    "Не подтверждено, что Предзнаменование оттачивания и предзнаменование истирания работают вместе. LazyPoe2 объединяет оба текста: свойство самого низкого уровня с этой стороны.",
  "The chart hides a Desecrated modifier to fracture at 1 in 3. Since patch 1.0 it doesn't count any more, so this plan adds three fillers, skips step 4 and fractures at 1 in 4.":
    "Схема прячет очернённое свойство, чтобы расколоть нужное с шансом 1 из 3. С обновления 1.0 оно больше не считается, поэтому этот план добавляет три свойства-заполнителя, пропускает шаг 4 и раскалывает с шансом 1 из 4.",
  "BIG MOD 1, at a tier you accept.": "BIG MOD 1 на тире, который вас устраивает.",
  "Nothing to redo: any modifier will do as a filler.":
    "Переделывать нечего: заполнителем может быть любое свойство.",
  "Cheaper, and enough for a filler.": "Дешевле и достаточно для заполнителя.",
  "One of these, at a tier you accept: {slots}.":
    "Одно из этих, на устраивающем вас тире: {slots}.",
  "An Orb of Annulment is left. It picks at random among what it can remove: this is where luck decides.":
    "Остаётся сфера отмены. Она выбирает случайно из того, что может удалить: здесь решает удача.",
  "It can't remove another modifier. Check first that the omen is active in the game.":
    "Другое свойство она удалить не может. Сначала проверьте в игре, что предзнаменование активно.",
  "If a wanted modifier goes, the plan looks for it again. If it is BIG MOD 2, the craft goes back to step 7.":
    "Если уйдёт нужное свойство, план снова будет его искать. Если это BIG MOD 2, крафт вернётся к шагу 7.",
  "A free slot for FINAL MOD, and every other modifier untouched.":
    "Свободное место для FINAL MOD, и все остальные свойства нетронуты.",
  "FINAL MOD if it is offered. Otherwise the highest level T1 modifier you don't want: it is the lock.":
    "FINAL MOD, если его предложат. Иначе — ненужное вам свойство T1 самого высокого уровня: оно послужит замком.",
  "BIG MOD 1 comes first: it is the one to fracture.":
    "BIG MOD 1 идёт первым: именно его нужно расколоть.",
  "Method 1 has no safe advice for the item as it is now. Go on by hand below: the plan follows as soon as the item changes.":
    "Для предмета в его нынешнем виде у метода 1 нет надёжного совета. Продолжайте вручную ниже: план вернётся, как только предмет изменится.",
  "Every modifier you wanted is on the item. Method 1 stops here.":
    "Все нужные вам свойства есть на предмете. Метод 1 на этом заканчивается.",
  "Other modifiers are left on the item. They aren't part of your goal, and removing one at random could cost a wanted one.":
    "На предмете остались и другие свойства. Они не входят в вашу цель, а случайное удаление одного из них может стоить нужного.",
  "Optional: removes the Desecrated modifier left, and nothing else.":
    "По желанию: удаляет оставшееся очернённое свойство и ничего больше.",
  "The value of BIG MOD 1 isn't known here. If it isn't the highest in the game, reroll it before the fracture: a Divine Orb no longer changes it afterwards.":
    "Значение BIG MOD 1 здесь неизвестно. Если оно не самое высокое в игре, перебросьте его до раскалывания: после него божественная сфера его уже не изменит.",
  "BIG MOD 1 isn't at its highest value. If you want better, reroll it before the fracture: a Divine Orb no longer changes it afterwards.":
    "Значение BIG MOD 1 не самое высокое. Если хотите лучше, перебросьте его до раскалывания: после него божественная сфера его уже не изменит.",
  "The item has to be Magic first. This orb adds one modifier, which can already be BIG MOD 1.":
    "Сначала предмет должен стать волшебным. Эта сфера добавляет одно свойство, и это уже может быть BIG MOD 1.",
  "Any other result is fine: the next step deals with it.":
    "Любой другой результат подойдёт: с ним разберётся следующий шаг.",
  "Only a Rare item can be fractured. The chart doesn't show it: a Regal Orb makes the item Rare and adds a first filler.":
    "Расколоть можно только редкий предмет. На схеме этого нет: сфера царей делает предмет редким и добавляет первый заполнитель.",
  "A Rare item with BIG MOD 1 and a filler.": "Редкий предмет с BIG MOD 1 и заполнителем.",
  "On a Magic item, Augmentation then Annulment is a cheaper way to look for a modifier than Perfect Chaos or Exalted Orbs. It stops working once the item is Rare.":
    "На волшебном предмете искать свойство сферами усиления и отмены дешевле, чем совершенными сферами хаоса или возвышения. Когда предмет станет редким, это перестанет работать.",
  "Remove the result with an Orb of Annulment and try again.":
    "Удалите результат сферой отмены и попробуйте снова.",
  "Surer: only the side BIG MOD 1 needs.": "Надёжнее: только та сторона, которая нужна BIG MOD 1.",
  "Another modifier takes the place of BIG MOD 1: it has to go before you try again.":
    "Место BIG MOD 1 занимает другое свойство: его нужно убрать, прежде чем пробовать снова.",
  "The slot of BIG MOD 1 is free.": "Место BIG MOD 1 свободно.",
  "If the other modifier goes instead, use another Orb of Annulment.":
    "Если вместо него уйдёт другое свойство, используйте ещё одну сферу отмены.",
  "Only adds on the side that is missing something.":
    "Добавляет только с той стороны, где чего-то не хватает.",
  "There is a free slot: an Exalted Orb adds a modifier and removes nothing. Omen of Whittling comes later, it only acts on Chaos Orbs.":
    "Есть свободное место: сфера возвышения добавляет свойство и ничего не удаляет. Предзнаменование оттачивания понадобится позже, оно действует только на сферы хаоса.",
  "The plan fills the free slots first, then replaces what you don't want.":
    "План сначала заполняет свободные места, а затем заменяет то, что вам не нужно.",
  "No slot is free for what is missing. With Omen of Whittling, a Chaos Orb removes the lowest level modifier (its level, not its tier), then adds another.":
    "Для недостающего нет свободного места. С Предзнаменованием оттачивания сфера хаоса удаляет свойство самого низкого уровня (именно уровня, а не тира), затем добавляет другое.",
  "What would go now is a modifier you don't want.": "Сейчас уйдёт свойство, которое вам не нужно.",
  "Alone, Omen of Whittling could remove {slots}: the Erasure omen keeps it to the other side.":
    "Само по себе Предзнаменование оттачивания могло бы удалить {slots}: предзнаменование истирания удерживает его на другой стороне.",
  "Alone, Omen of Whittling would act where nothing is missing: the Erasure omen points it to the right side.":
    "Само по себе Предзнаменование оттачивания подействовало бы там, где всё на месте: предзнаменование истирания направляет его на нужную сторону.",
  "Read the plan again before each Chaos Orb: the lowest level modifier may be another one.":
    "Перечитывайте план перед каждой сферой хаоса: самый низкий уровень может оказаться уже у другого свойства.",
  "Don't use Omen of Whittling now: it could remove {slots}, which has the lowest level or shares it.":
    "Не используйте сейчас Предзнаменование оттачивания: оно могло бы удалить {slots}, где самый низкий уровень или такой же.",
  "Omen of Whittling wouldn't remove a modifier that is in the way now.":
    "Сейчас Предзнаменование оттачивания не удалило бы мешающее свойство.",
  "The level of one modifier isn't known: it may be the lowest too.":
    "Уровень одного свойства неизвестен: он тоже может быть самым низким.",
  "A modifier you don't want goes, and an Exalted Orb can fill its slot.":
    "Уходит ненужное вам свойство, и его место может занять сфера возвышения.",
  "Lets you reroll the options once.": "Позволяет один раз перебросить варианты.",
  "The Desecrated modifier isn't revealed yet: reveal it at the Well of Souls. No other bone is used.":
    "Очернённое свойство ещё не раскрыто: раскройте его у Колодца душ. Другая кость не тратится.",
  "FINAL MOD, if it is offered.": "FINAL MOD, если его предложат.",
  "Pick any option: Omen of Light with an Orb of Annulment then removes it, and nothing else.":
    "Выберите любой вариант: затем Предзнаменование света со сферой отмены удалит его и ничего больше.",
  "Cheaper, but it can offer lower level modifiers.":
    "Дешевле, но может предложить свойства более низкого уровня.",
  "A Fractured modifier can't be removed: start again with another base.":
    "Расколотое свойство нельзя удалить: начните заново с другой основой.",
  "Only FINAL MOD is missing. Omen of Light makes sure the Orb of Annulment removes the Desecrated modifier and nothing else.":
    "Не хватает только FINAL MOD. Предзнаменование света гарантирует, что сфера отмены удалит очернённое свойство и ничего больше.",
  "Only FINAL MOD is missing. A bone with a Necromancy omen adds on its side only, and you pick among the options offered.":
    "Не хватает только FINAL MOD. Кость с предзнаменованием некромантии добавляет только на своей стороне, и вы выбираете из предложенных вариантов.",
  "Pick any option, remove it with Omen of Light and an Orb of Annulment, then try again.":
    "Выберите любой вариант, удалите его Предзнаменованием света и сферой отмены, затем попробуйте снова.",
  "The Fractured modifier isn't one you want, and it takes the place of one.":
    "Расколотое свойство не из тех, что вам нужны, и занимает место одного из них.",
  "Only FINAL MOD is missing, and a modifier you don't want is in its place.":
    "Не хватает только FINAL MOD, и на его месте ненужное вам свойство.",
  "The Fractured modifier isn't one you want, or its tier is too low.":
    "Расколотое свойство не из тех, что вам нужны, или его тир слишком низок.",
  "BIG MOD 1 is Desecrated here, and a Desecrated modifier can't be fractured: it has to come from an orb.":
    "Здесь BIG MOD 1 — очернённое свойство, а очернённое свойство нельзя расколоть: оно должно прийти от сферы.",
  "Adds without removing anything, while there is a free slot.":
    "Добавляет, ничего не удаляя, пока есть свободное место.",
  "The item is already Rare, so Augmentation no longer works on it: a Chaos Orb replaces a modifier at random.":
    "Предмет уже редкий, поэтому сфера усиления на него больше не действует: сфера хаоса заменяет случайное свойство.",
  "Try again, or start from a Magic item of the same base, as the chart does.":
    "Попробуйте снова или начните с волшебного предмета на той же основе, как на схеме.",
  "A Fractured modifier can't be removed any more: everything else can then be changed without losing it.":
    "Расколотое свойство уже нельзя удалить: всё остальное можно менять, не теряя его.",
  "Also on the item: {slots}. If one of them is fractured instead, the plan goes on from it.":
    "На предмете есть и другие: {slots}. Если расколется одно из них, план продолжит с ним.",
  "BIG MOD 1 is Fractured.": "BIG MOD 1 расколото.",
  "If a filler is fractured, this item is lost for the plan: start again with another base.":
    "Если расколется заполнитель, этот предмет для плана потерян: начните заново с другой основой.",
  "The Fracturing Orb needs four modifiers that aren't Desecrated: add fillers until there are four, no more.":
    "Раскалывающей сфере нужны четыре неочернённых свойства: добавляйте заполнители, пока их не станет четыре, но не больше.",
  "One more filler.": "Ещё один заполнитель.",
  "The item is full, and its Desecrated modifier doesn't count for the Fracturing Orb: it takes the place of a filler.":
    "Предмет заполнен, а очернённое свойство для раскалывающей сферы не считается: оно занимает место заполнителя.",
  "A free slot for a filler.": "Свободное место для заполнителя.",
  "{slots} is Fractured instead of BIG MOD 1: it holds the item just as well, so the plan goes on from it.":
    "Вместо BIG MOD 1 расколото {slots}: оно держит предмет не хуже, поэтому план продолжает с ним.",
  "Removes and adds in one go: compare the prices.":
    "Удаляет и добавляет за один раз: сравните цены.",
  "The fillers did their work. The Fractured modifier stays, so an Orb of Annulment only removes what you don't want.":
    "Заполнители сделали своё дело. Расколотое свойство остаётся, поэтому сфера отмены удаляет только ненужное.",
  "Exalted Orb then Annulment does what a Chaos Orb does, sometimes for less. Only the unwanted modifier can go.":
    "Сфера возвышения, а затем сфера отмены делают то же, что сфера хаоса, иногда дешевле. Уйти может только ненужное свойство.",
  "One filler less. Go on until only the Fractured modifier is left.":
    "Одним заполнителем меньше. Продолжайте, пока не останется только расколотое свойство.",
  "Only the Fractured modifier is left.": "Осталось только расколотое свойство.",
  "Nothing you want can be removed here.": "Здесь нельзя удалить ничего из того, что вам нужно.",
  "Already on the item: {slots}. The plan avoids emptying the item, which could remove it.":
    "Уже на предмете: {slots}. План не опустошает предмет, чтобы этого не потерять.",
  "The second BIG MOD comes before the others, while nothing else can be lost.":
    "Второй BIG MOD идёт раньше остальных, пока больше нечего терять.",
  "Omen of Light makes sure the Orb of Annulment only removes the Desecrated modifier.":
    "Предзнаменование света гарантирует, что сфера отмены удалит только очернённое свойство.",
  "The Desecrated modifier is gone, the others stay.":
    "Очернённого свойства больше нет, остальные на месте.",
  "The lock: a bad modifier of high level keeps the slot of FINAL MOD. While it is there it can't be added again, Omen of Whittling goes for lower ones first, and Omen of Light can remove it later without touching the rest.":
    "Замок: плохое свойство высокого уровня держит место FINAL MOD. Пока оно там, его нельзя добавить снова, Предзнаменование оттачивания сначала берёт более низкие, а Предзнаменование света потом удалит его, не трогая остальное.",
  "If nothing suits, pick any option: Omen of Light with an Orb of Annulment removes it, then try again.":
    "Если ничего не подходит, выберите любой вариант: Предзнаменование света со сферой отмены удалит его, затем попробуйте снова.",
  "The Desecrated modifier isn't on the side of FINAL MOD: it takes the place of another one.":
    "Очернённое свойство не на стороне FINAL MOD: оно занимает место другого.",
  "The Desecrated modifier keeps {slot} from being added by an orb: it is no good as a lock.":
    "Очернённое свойство не даёт сфере добавить {slot}: как замок оно не годится.",
  "LazyPoe2 can't compare the level of this Desecrated modifier with the others: Omen of Whittling could remove it.":
    "LazyPoe2 не может сравнить уровень этого очернённого свойства с другими: Предзнаменование оттачивания может его удалить.",
  "This lock is too low (level {level}): take a T1 of high level, or Omen of Whittling will remove it first.":
    "Этот замок слишком низкий (уровень {level}): возьмите T1 высокого уровня, иначе Предзнаменование оттачивания удалит его первым.",
  "Method 1": "Метод 1",
  "Choose the item you want: LazyPoe2 says what to do next, step by step.":
    "Выберите нужный вам предмет: LazyPoe2 шаг за шагом скажет, что делать дальше.",
  "Pick each modifier and the worst tier you accept. BIG MOD 1 is the one that will be Fractured: take the hardest to get. NICE MODS and FINAL MOD are optional.":
    "Выберите каждое свойство и худший тир, который вас устроит. BIG MOD 1 будет расколот: возьмите самое труднодоступное. NICE MODS и FINAL MOD необязательны.",
  "Choose a modifier…": "Выберите свойство…",
  "Worst tier accepted: {slot}": "Худший принятый тир: {slot}",
  "T1 only (level {level})": "Только T1 (уровень {level})",
  "T{tier} or better (level {level})": "T{tier} или лучше (уровень {level})",
  "Guide me": "Вести меня",
  "Keep the current goal": "Оставить нынешнюю цель",
  "Goal kept from the last item of the same base and item level. The plan is read again from this copy.":
    "Цель сохранена с прошлого предмета с той же основой и тем же уровнем. План заново составлен по этой копии.",
  "T1 only": "Только T1",
  "T{tier} or better": "T{tier} или лучше",
  "On the item": "Есть на предмете",
  "Missing": "Не хватает",
  "Change the goal": "Изменить цель",
  "Forget it": "Забыть её",
  "Goal reached": "Цель достигнута",
  "Start again with another base": "Начните заново с другой основой",
  "Step {n} of 12": "Шаг {n} из 12",
  "First, if you want: {name}": "Сначала, если хотите: {name}",
  "Open this step": "Открыть этот шаг",
  "Chance: {chance}": "Шанс: {chance}",
  "Risk: it can remove {slots}, among {n} modifiers.":
    "Риск: может быть удалено {slots}, всего свойств: {n}.",
  "Risk: it can remove {slots}, among {n} modifiers: {chance} to lose one of them.":
    "Риск: может быть удалено {slots}, всего свойств: {n}; шанс потерять одно из нужных: {chance}.",
  "Why:": "Почему:",
  "What you want:": "Что вам нужно:",
  "If not:": "Если нет:",
  "Or:": "Или:",
  "Do the step in the game, then add the result you got below, or copy the item again: the plan follows the item. It is advice, never a promise of the result.":
    "Сделайте шаг в игре, затем добавьте ниже полученный результат или скопируйте предмет ещё раз: план следует за предметом. Это совет, а не обещание результата.",
  "Desecrated-only prefixes": "Префиксы только от очернения",
  "Desecrated-only suffixes": "Суффиксы только от очернения",
  "Close Advanced Crafting": "Закрыть «Расширенный крафт»",
  "Copies the hovered item and opens every crafting method on it, simulated: nothing is crafted in the game. Not set by default: the hammer button on the item and the price check does the same.":
    "Копирует предмет под курсором и открывает для него все методы крафта в симуляции: в игре ничего не создаётся. По умолчанию клавиша не назначена: то же делает кнопка с молотом на предмете и в проверке цены.",
  "Copy, preview and extraction": "Копирование, предпросмотр и извлечение",
  "Corrupted, enchantment added: {mod}": "Осквернено, добавлено зачарование: {mod}",
  "Corrupted, with no other change": "Осквернено без других изменений",
  "Corruption": "Осквернение",
  "Cost of one use: unknown, no price for {names}":
    "Стоимость одного применения: неизвестна, нет цены: {names}",
  "Cost of one use: {price}": "Стоимость одного применения: {price}",
  "Desecrated: {mod}": "Очернено: {mod}",
  "Desecration (abyssal bones)": "Очернение (кости Бездны)",
  "Doesn't work on this item": "Не действует на этот предмет",
  "Empty sockets now": "Пустых гнёзд сейчас",
  "Every crafting method, simulated on this item.":
    "Все методы крафта, смоделированные на этом предмете.",
  "Fluxes": "Расплавы",
  "Fractured in a step": "Расколото на одном из шагов",
  "Fractured: it can't be changed.": "Расколото: изменить нельзя.",
  "Fractured: {mod}": "Расколото: {mod}",
  "from {min} to {max}": "от {min} до {max}",
  "Gem level: {n}": "Уровень камня: {n}",
  "Gems": "Камни",
  "I have unlocked this recipe at the Anvil": "Этот рецепт открыт у меня на наковальне",
  "Idols": "Идолы",
  "Implicit values rerolled.": "Значения собственного свойства переброшены.",
  "It has no modifier for this item type.": "Для этого типа предметов свойства нет.",
  "It is a simulation: nothing is done in the game. Where the rules, the chances or the results aren't known, it says so and stops instead of guessing.":
    "Это симуляция: в игре ничего не делается. Где правила, шансы или результаты неизвестны, так и сказано, и симуляция останавливается, а не угадывает.",
  "It works on Waystones only and isn't simulated. Players report that patch 1.0 removed it; LazyPoe2 couldn't confirm it from an official source.":
    "Действует только на путевые камни и не моделируется. Игроки сообщают, что обновление 1.0 убрало её; официального подтверждения LazyPoe2 не нашёл.",
  "Item copied": "Предмет скопирован",
  "Its \"otherworldly modifiers\" and their chances aren't in LazyPoe2's data: its result can't be simulated.":
    "Её «otherworldly modifiers» и их шансов нет в данных LazyPoe2: результат нельзя смоделировать.",
  "Its tiers aren't in LazyPoe2's data.": "Тиров этого свойства нет в данных LazyPoe2.",
  "Jewels": "Самоцветы",
  "LazyPoe2 doesn't know every possible result of this method, so the simulated item can't continue from it.":
    "LazyPoe2 знает не все возможные результаты этого метода, поэтому симулированный предмет не может продолжить с него.",
  "LazyPoe2 has no verified rule for this method: only the game's own text is shown.":
    "У LazyPoe2 нет проверенного правила для этого метода: показан только текст самой игры.",
  "Liquid Emotions": "Жидкие эмоции",
  "Mark it on the item itself: the result comes next.":
    "Отметьте его на самом предмете: затем появится результат.",
  "Mark the modifier on the item first.": "Сначала отметьте свойство на предмете.",
  "Mark {n}: which modifier did the Reforging Bench give?":
    "Метка {n}: какое свойство дал верстак для перековки?",
  "Marked: {mod}": "Помечено: {mod}",
  "May work: depends on something the copy doesn't say":
    "Может подействовать: зависит от того, чего нет в копии",
  "Mirrored": "Отражено",
  "Mirrored copy created: the steps continue on the copy, the original item is unchanged.":
    "Отражённая копия создана: шаги продолжаются на копии, исходный предмет не изменён.",
  "Modifier level {level}": "Уровень свойства {level}",
  "Modifier values aren't recalculated for the new quality.":
    "Значения свойств не пересчитываются для нового качества.",
  "No simple eligible explicit elemental-resistance modifier was recognised. Hybrid and special modifiers are not inferred from matching words.":
    "Простое подходящее свойство сопротивления стихиям не распознано. Гибридные и особые свойства не выводятся по похожим словам.",
  "Physical Damage": "Физический урон",
  "Armour, Evasion Rating, Energy Shield and physical damage are recalculated for the new quality from the rounded values copied: they can be off by one. Nothing else is recalculated.":
    "Броня, уклонение, энергетический щит и физический урон пересчитываются для нового качества из скопированных округлённых значений: возможна ошибка на единицу. Больше ничего не пересчитывается.",
  "The item already has a modifier of the resistance this Flux gives. What it does then isn't established.":
    "На предмете уже есть свойство того сопротивления, которое даёт этот расплав. Что произойдёт в этом случае, не установлено.",
  "No resistance modifier this Flux can transform was recognised on the item.":
    "На предмете не распознано свойство сопротивления, которое может превратить этот расплав.",
  "Click the resistance the Flux transformed": "Щёлкните сопротивление, которое превратил расплав",
  "To be transformed": "Будет превращено",
  "Transformed: {mod}": "Превращено: {mod}",
  "Which modifier is it now? The tier the game counts as equivalent isn't established: choose the one you got.":
    "Какое это теперь свойство? Какой тир игра считает равноценным, не установлено: выберите тот, что получили.",
  "The result of a resistance Flux is the tier you chose: LazyPoe2 doesn't know which one the game counts as equivalent.":
    "Результат расплава сопротивления — выбранный вами тир: LazyPoe2 не знает, какой из них игра считает равноценным.",
  "Modifier {n} of 4: which one was added?": "Свойство {n} из 4: какое добавилось?",
  "Most sockets this item can have": "Наибольшее число гнёзд этого предмета",
  "Names from the public economy lists of {date} and the game data {version}. A missing price doesn't mean a method was removed.":
    "Названия взяты из открытых списков экономики от {date} и данных игры {version}. Отсутствие цены не означает, что метод убран.",
  "New base: {base}": "Новая основа: {base}",
  "No longer obtainable: GGG removed it. An old copy may still exist, but it isn't offered as a current method.":
    "Больше не получить: GGG убрала это. Старый экземпляр может ещё существовать, но как действующий метод он не предлагается.",
  "No modifier in LazyPoe2's data can be added here.":
    "Ни одно свойство из данных LazyPoe2 нельзя добавить сюда.",
  "No verified recipe for this item uses this material.":
    "Ни один проверенный рецепт для этого предмета не использует этот материал.",
  "None of the methods this omen changes can be used on the item as it is now.":
    "Ни один из методов, которые меняет это предзнаменование, нельзя применить к предмету в его нынешнем виде.",
  "None yet: pick a method, then the result you got or want.":
    "Пока нет: выберите метод, затем полученный или желаемый результат.",
  "New: no rules known yet": "Новое: правила ещё неизвестны",
  "Not used on an item: access, progress and encounters":
    "Не применяется к предмету: доступ, прогресс и сражения",
  "Nothing matches this search.": "Ничего не найдено по этому запросу.",
  "Omen of Putrefaction: how many Unrevealed modifiers it leaves isn't known, so the simulated item can't continue from it.":
    "Предзнаменование разложения: неизвестно, сколько нераскрытых свойств оно оставляет, поэтому симулированный предмет не может продолжить с него.",
  "Omens": "Предзнаменования",
  "Omens that change it": "Предзнаменования, которые это меняют",
  "Only a suffix can take a Bloodmark.": "Кровавую метку может получить только суффикс.",
  "Hidden: {n}. They don't work on this item as it is now, or are only for information. Untick “Only what works on this item” to see them.":
    "Скрыто: {n}. Они не действуют на этот предмет в его нынешнем виде или даны только для сведения. Снимите отметку «Только то, что действует на этот предмет», чтобы их увидеть.",
  "At first, only the methods that work on the item as it is now are listed. Untick “Only what works on this item” to see the others, each with the reason.":
    "Сначала показаны только способы, которые действуют на предмет в его нынешнем виде. Снимите отметку «Только то, что действует на этот предмет», чтобы увидеть остальные, каждый с причиной.",
  "Only what works on this item": "Только то, что действует на этот предмет",
  "Open a family or search a method. ✓ works on the item as it is now, ? depends on something the copy doesn't say, ✗ doesn't work and says why.":
    "Откройте семейство или найдите метод. ✓ действует на предмет в его нынешнем виде, ? зависит от того, чего нет в копии, ✗ не действует, и указано почему.",
  "Open it with the hammer button on an item, with the Advanced Crafting button of its price check, or with its own shortcut: it has none until you choose one in Options → Shortcuts.":
    "Открывается кнопкой с молотом на предмете, кнопкой «Расширенный крафт» в проверке цены или своей горячей клавишей: она не назначена, пока вы не выберете её в «Настройки → Горячие клавиши».",
  "Other augments": "Другие усилители",
  "Pick a method, its omens, then the result: the simulated item changes and the next methods follow it. Undo last step, Reset to the copied item, and the total cost are beside it.":
    "Выберите метод, его предзнаменования, затем результат: симулированный предмет изменится, и следующие методы будут учитывать это. Рядом — «Отменить последний шаг», «Вернуть скопированный предмет» и общая стоимость.",
  "Prefix": "Префикс",
  "Prefix or suffix: not known": "Префикс или суффикс: неизвестно",
  "Prefix, full": "Префикс, мест нет",
  "Prefix, {n} free": "Префикс, свободно: {n}",
  "Prefix, {n} free once Rare": "Префикс, свободно у редкого: {n}",
  "price unknown": "цена неизвестна",
  "Quality": "Качество",
  "Quality after this use, in %": "Качество после применения, в %",
  "Quality: {from}% → {to}%": "Качество: {from}% → {to}%",
  "Quality: {n}%": "Качество: {n}%",
  "Removed from the game": "Убрано из игры",
  "Removed: {mod}": "Удалено: {mod}",
  "Removes one of the {n} modifiers outlined on the item: removing another one leaves no valid result. The chances in this case aren't established, so none is shown.":
    "Удаляет одно из обведённых на предмете свойств ({n}): при удалении другого верного результата не остаётся. Шансы для этого случая не установлены, поэтому не показаны.",
  "Removes the modifier outlined on the item: removing another one leaves no valid result.":
    "Удаляет обведённое на предмете свойство: при удалении другого верного результата не остаётся.",
  "Rerolled": "Переброшено",
  "A patch changed the range of a modifier since this item was copied: the new range is shown.":
    "С тех пор как предмет был скопирован, обновление изменило диапазон одного свойства: показан новый диапазон.",
  "Rerolled values are shown as their range: the new values can't be known.":
    "Переброшенные значения показаны диапазоном: новые значения узнать нельзя.",
  "Reset to the copied item": "Вернуть скопированный предмет",
  "Revealed: {mod}": "Раскрыто: {mod}",
  "Rings": "Кольца",
  "Sanctified": "Освящено",
  "Search a method, an effect or a modifier…": "Найти метод, эффект или свойство…",
  "Shown for information": "Показано для сведения",
  "Simulated item": "Симулированный предмет",
  "Socketed: {mod}": "Вставлено: {mod}",
  "The empty-socket count must be zero or a whole number above it.":
    "Число пустых гнёзд должно быть нулём или целым числом больше нуля.",
  "No empty socket, by your assumptions. To put this augment in the place of a socketed one, tick the replacement.":
    "По вашим допущениям пустых гнёзд нет. Чтобы поставить этот усилитель вместо вставленного, отметьте замену.",
  "No socketed augment to replace: the item shows no augment effect, or all its sockets are said to be empty.":
    "Заменять нечего: на предмете не видно эффекта усилителя или указано, что все гнёзда пусты.",
  "Takes the place of the socketed augment you choose, which is lost. The game's own text says it of most augments: they can't be retrieved, but another one can replace them. A few say they can't be replaced. The copy doesn't say which augments are socketed, nor whether one is Socket-Bound. Whether a Socket-Bound augment can be replaced isn't established.":
    "Занимает место выбранного вами вставленного усилителя, который теряется. Так говорит текст самой игры о большинстве усилителей: извлечь их нельзя, но другой может их заменить. О некоторых сказано, что заменить их нельзя. В копии не указано, какие усилители вставлены и привязан ли один из них к гнезду. Можно ли заменить привязанный к гнезду усилитель, не установлено.",
  "Its own text says it can't be replaced.":
    "В его собственном тексте сказано, что заменить его нельзя.",
  "Replaced: {mod}": "Заменено: {mod}",
  "A socketed effect given by several augments lost one of them: its new value isn't known, the old one is still shown.":
    "Эффект от нескольких вставленных усилителей лишился одного из них: новое значение неизвестно, показано прежнее.",
  "Which socketed augment goes? Its effect:": "Какой вставленный усилитель уходит? Его эффект:",
  "Did the same augment give another effect?": "Этот же усилитель давал ещё один эффект?",
  "No other effect": "Другого эффекта нет",
  "Does another socketed augment give this effect too?":
    "Даёт ли этот эффект и другой вставленный усилитель?",
  "No: the effect goes away": "Нет: эффект пропадает",
  "Yes: part of it stays, its value isn't known": "Да: часть остаётся, её значение неизвестно",
  "Replace a socketed augment: you say which one goes":
    "Заменить вставленный усилитель: какой уходит, говорите вы",
  "What did the Vaal Orb do? LazyPoe2's data only has its enchantments: the other results are yours to enter, and the list may be incomplete.":
    "Что сделала сфера ваал? В данных LazyPoe2 есть только её зачарования: остальные результаты вводите вы, и список может быть неполным.",
  "A result of the Vaal Orb was entered by you: LazyPoe2's data doesn't confirm that it exists.":
    "Результат сферы ваал введён вами: данные LazyPoe2 не подтверждают, что он существует.",
  "Entered by you: one more Augment Socket": "Введено вами: ещё одно гнездо для усилителя",
  "Corrupted, one more Augment Socket (entered by you).":
    "Осквернено, ещё одно гнездо для усилителя (введено вами).",
  "Entered by you: modifiers were replaced by others": "Введено вами: свойства заменены другими",
  "Click each modifier the Vaal Orb replaced":
    "Щёлкните каждое свойство, которое заменила сфера ваал",
  "Replaced": "Заменено",
  "New modifier {n} of {total}: which one is it?": "Новое свойство {n} из {total}: какое это?",
  "Corrupted, modifiers replaced (entered by you).":
    "Осквернено, свойства заменены (введено вами).",
  "Sockets": "Гнёзда",
  "Soul Cores": "Ядра душ",
  "Start this step again": "Начать этот шаг заново",
  "Steps": "Шаги",
  "Suffix": "Суффикс",
  "Suffix, full": "Суффикс, мест нет",
  "Suffix, {n} free": "Суффикс, свободно: {n}",
  "Suffix, {n} free once Rare": "Суффикс, свободно у редкого: {n}",
  "Support Gem Sockets: {n}": "Гнёзда поддержки: {n}",
  "The active omen only removes a Desecrated modifier.":
    "Активное предзнаменование удаляет только очернённое свойство.",
  "The active omen only removes a prefix.": "Активное предзнаменование удаляет только префикс.",
  "The active omen only removes a suffix.": "Активное предзнаменование удаляет только суффикс.",
  "The active omen removes the lowest level modifier.":
    "Активное предзнаменование удаляет свойство самого низкого уровня.",
  "The catalyst quality is consumed.": "Качество от катализатора расходуется.",
  "The family of a guaranteed modifier isn't known: the next lists may still offer a similar one.":
    "Семейство гарантированного свойства неизвестно: в следующих списках может остаться похожее.",
  "The final modifiers of this Unique aren't in LazyPoe2's data: the chain stops here.":
    "Итоговых свойств этого уникального предмета нет в данных LazyPoe2: цепочка останавливается здесь.",
  "The game picks it at random: you choose which outcome to simulate, not what the game will do.":
    "Игра выбирает случайно: вы выбираете, какой исход моделировать, а не то, что сделает игра.",
  "The guaranteed modifier would have no free slot.":
    "Для гарантированного свойства не было бы свободного места.",
  "The item already has a modifier of the guaranteed one's family.":
    "На предмете уже есть свойство того же семейства, что и гарантированное.",
  "The item and my character can still use this augment":
    "Предмет и мой персонаж ещё могут использовать этот усилитель",
  "The item became Corrupted": "Предмет стал осквернённым",
  "The item became Corrupted.": "Предмет стал осквернённым.",
  "The maximum quality isn't known for this copy.":
    "Максимальное качество для этой копии неизвестно.",
  "The new base isn't in LazyPoe2's data: the chain stops here.":
    "Новой основы нет в данных LazyPoe2: цепочка останавливается здесь.",
  "The outlined modifiers can be marked. Click again to unmark.":
    "Обведённые свойства можно пометить. Щёлкните ещё раз, чтобы снять метку.",
  "The result is a prefix and the prefixes are full: removing a suffix makes no room for it.":
    "Результат — префикс, а места для префиксов заняты: удаление суффикса не освободит ему место.",
  "The result is a suffix and the suffixes are full: removing a prefix makes no room for it.":
    "Результат — суффикс, а места для суффиксов заняты: удаление префикса не освободит ему место.",
  "The verified recipe for this base doesn't use this material.":
    "Проверенный рецепт для этой основы не использует этот материал.",
  "This bone is for another item type.": "Эта кость для другого типа предметов.",
  "This copy doesn't say which modifiers are prefixes or suffixes, so their crafts can't be simulated.":
    "В этой копии не указано, какие свойства префиксы, а какие суффиксы, поэтому крафт с ними нельзя смоделировать.",
  "This depends on something the copied item doesn't say. Fill in the assumptions under the method to simulate it.":
    "Это зависит от того, чего нет в скопированном предмете. Заполните допущения под методом, чтобы его смоделировать.",
  "This is a material, not an item to craft. Copy a piece of gear, a jewel, a flask, a Waystone, a tablet or a skill gem.":
    "Это материал, а не предмет для крафта. Скопируйте экипировку, самоцвет, флакон, путевой камень, плитку или камень умения.",
  "This is for equipment, not for gems.": "Это для экипировки, а не для камней.",
  "This isn't used on an item: shown for completeness, with nothing to simulate.":
    "Не применяется к предмету: показано для полноты, моделировать нечего.",
  "This item is unidentified: identify it and copy it again to simulate its modifiers.":
    "Этот предмет не опознан: опознайте его и скопируйте снова, чтобы моделировать его свойства.",
  "This material is for another item type.": "Этот материал для другого типа предметов.",
  "This method can't change this modifier.": "Этот метод не может изменить это свойство.",
  "This omen has no effect on this item type.":
    "Это предзнаменование не действует на этот тип предметов.",
  "To be fractured": "Будет расколото",
  "To be removed": "Будет удалено",
  "To be upgraded": "Будет улучшено",
  "Undo last step": "Отменить последний шаг",
  "Upgraded": "Улучшено",
  "Upgraded by one tier: {mod}": "Повышено на один тир: {mod}",
  "Use it with": "Использовать вместе с",
  "Used on its own to create or level a gem in the game: it doesn't change the item shown here.":
    "Используется сам по себе, чтобы создать камень в игре или повысить его уровень: показанный здесь предмет не меняется.",
  "Values after Sanctification aren't modelled: they may not follow the ranges shown.":
    "Значения после освящения не моделируются: они могут выходить за показанные диапазоны.",
  "Values rerolled, item Sanctified.": "Значения переброшены, предмет освящён.",
  "Fractured modifiers keep their values.": "Расколотые свойства сохраняют свои значения.",
  "Values rerolled.": "Значения переброшены.",
  "Verified recipes": "Проверенные рецепты",
  "Verisium Runeforging": "Рунная ковка веризием",
  "Weapons and quivers": "Оружие и колчаны",
  "What it gives, by item type": "Что это даёт, по типам предметов",
  "What the steps added or changed on the simulated item is lit, with a tag: Added, Upgraded, Rerolled… The modifiers of the copied item keep their colour.":
    "То, что шаги добавили или изменили на симулированном предмете, подсвечено и отмечено: «Добавлено», «Улучшено», «Переброшено»… Свойства скопированного предмета сохраняют свой цвет.",
  "Some results are yours to enter, and say so: which socketed augment is replaced, what a Vaal Orb did that LazyPoe2's data doesn't have, the tier a resistance Flux gave.":
    "Некоторые результаты вводите вы, и об этом сказано: какой вставленный усилитель заменён, что сделала сфера ваал, если этого нет в данных LazyPoe2, какой тир дал расплав сопротивления.",
  "After a quality change, Armour, Evasion Rating, Energy Shield and physical damage are recalculated, as long as no modifier changed before it.":
    "После изменения качества броня, уклонение, энергетический щит и физический урон пересчитываются, если до этого не менялось ни одно свойство.",
  "The item's sockets have their own rows too. The copy doesn't say if one holds a Socket-Bound augment: the total counts those, Augmentable Sockets doesn't. Both start unticked, except Augmentable Sockets on an exceptional base.": "У гнёзд предмета тоже есть свои строки. В копии не указано, есть ли в гнезде привязанный к нему усилитель: общее число их учитывает, «Гнёзда для усилителей» — нет. Сначала обе строки не отмечены, кроме «Гнёзд для усилителей» у исключительной основы.",
  "When a poe.ninja category doesn't answer, the others still show. Options → Prices names the missing ones, asked for again later: an item without a price isn't worth zero.":
    "Если категория poe.ninja не отвечает, остальные всё равно показаны. «Настройки → Цены» называет недостающие, они будут запрошены позже: предмет без цены не равен нулю.",
  "When a method removes or changes a modifier, click that modifier on the item to mark it, then pick the result that takes its place. Click it again to unmark it.":
    "Если метод удаляет или меняет свойство, щёлкните это свойство на предмете, чтобы отметить его, затем выберите результат, который займёт его место. Щёлкните ещё раз, чтобы снять отметку.",
  "Whether an upgraded modifier also becomes Fractured isn't established: the next steps assume it doesn't.":
    "Становится ли улучшенное свойство ещё и расколотым, не установлено: следующие шаги считают, что нет.",
  "Whether this modifier is a prefix or a suffix isn't in LazyPoe2's data, so the next steps can't be simulated.":
    "В данных LazyPoe2 не указано, префикс это или суффикс, поэтому следующие шаги нельзя смоделировать.",
  "Which Bloodforged modifier did the Reforging Bench give?":
    "Какое кровавое свойство дал верстак для перековки?",
  "Which guaranteed modifier was added?": "Какое гарантированное свойство добавилось?",
  "Which modifier did the omen add as well?": "Какое свойство добавило ещё и предзнаменование?",
  "Which modifier did you pick at the Well of Souls?": "Какое свойство вы выбрали у Колодца душ?",
  "Which modifier was added?": "Какое свойство добавилось?",
  "without {names}: no price known": "без {names}: цена неизвестна",
  "Works on this item": "Действует на этот предмет",
  "You can still browse every method below.": "Ниже всё равно можно просмотреть все методы.",
  "Your assumptions: the copied item doesn't say this":
    "Ваши допущения: в скопированном предмете этого нет",
  "{chance} each": "{chance} каждое",
  "{n} methods and materials. ✓ works on the item as it is now, ? depends on something the copy doesn't say, ✗ doesn't work, i for information.":
    "{n} {n|метод и материал|метода и материала|методов и материалов}. ✓ действует на предмет в его нынешнем виде, ? зависит от того, чего нет в копии, ✗ не действует, i для сведения.",
  "{n} usable": "доступно: {n}",
  "{skill}: Level {level}": "{skill}: уровень {level}",
  "Abyssal Bones": "Кости Бездны",
  "Accessories": "Бижутерия",
  "Active filters ({n})": "Активные фильтры ({n})",
  "Add a group:": "Добавить группу:",
  "Add a modifier": "Добавить свойство",
  "Add a modifier: fire resistance, empty prefix…":
    "Добавить свойство: сопротивление огню, свободный префикс…",
  "Add this modifier": "Добавить это свойство",
  "Adds it to the first And group, at least 1": "Добавляет его в первую группу «И», не меньше 1",
  "Advanced Trading": "Расширенная торговля",
  "Amulet": "Амулет",
  "And": "И",
  "Any Accessory": "Любая бижутерия",
  "Any Armour": "Любой доспех",
  "Any Augment": "Любой усилитель",
  "Any Caster Weapon": "Любое чародейское оружие",
  "Any Currency": "Любая валюта",
  "Any Endgame Item": "Любой высокоуровневый предмет",
  "Any Flask": "Любой флакон",
  "Any Gem": "Любой камень",
  "Any Jewel": "Любой самоцвет",
  "Any Non-Unique": "Любой неуникальный",
  "Any One-Handed Melee Weapon": "Любое одноручное оружие ближнего боя",
  "Any Ranged Weapon": "Любое оружие дальнего боя",
  "Any Shield": "Любой щит",
  "Any Time": "В любое время",
  "Any Two-Handed Melee Weapon": "Любое двуручное оружие ближнего боя",
  "Any Weapon": "Любое оружие",
  "Applied": "Применено",
  "Area Level": "Уровень области",
  "At least min (and at most max) of the modifiers ticked here.":
    "Не меньше «мин.» (и не больше «макс.») отмеченных здесь свойств.",
  "Attacks per Second": "Атак в секунду",
  "Augment": "Усилитель",
  "Augmentable Sockets": "Гнёзда для усилителей",
  "Back to the price check": "Назад к проверке цены",
  "Barya": "Бария",
  "Barya Sacred Water": "Святая вода барии",
  "Belt": "Пояс",
  "Block": "Блок",
  "Body Armour": "Нательная броня",
  "Bow": "Лук",
  "Breach": "Разлом",
  "Breachstone": "Камень Разлома",
  "Buckler": "Баклер",
  "Bulk exchange": "Массовый обмен",
  "Buyout or Fixed Price": "Выкуп или фикс. цена",
  "Buyout Price": "Цена выкупа",
  "Category": "Категория",
  "Chaos Orb": "Сфера хаоса",
  "Charm": "Оберег",
  "Choose at least one item under What I want.": "Выберите хотя бы один предмет в «Что мне нужно».",
  "Claw": "Коготь",
  "Click to remove this filter": "Щёлкните, чтобы убрать этот фильтр",
  "Collapse Listings by Account": "Свернуть списки согласно аккаунтам",
  "Count": "Количество",
  "Cowardly": "Трусливый",
  "Crafted": "Ремесленное",
  "Crest Shield": "Гербовый щит",
  "Critical Chance": "Шанс критического удара",
  "Crossbow": "Самострел",
  "Cultivated Vaal Unique": "Культивированный уникальный предмет ваал",
  "Dagger": "Кинжал",
  "Damage": "Урон",
  "Damage per Second": "Урон в секунду",
  "Deadly": "Смертельный",
  "Delirium": "Делириум",
  "Desecrated": "Очернённое",
  "Dexterity": "Ловкость",
  "Divination Card": "Гадальная карта",
  "Divine Orb": "Божественная сфера",
  "Each modifier's value times its weight, added up: the sum must be between min and max.":
    "Значение каждого свойства, умноженное на его вес, складывается: сумма должна быть между «мин.» и «макс.».",
  "Enchant": "Зачарование",
  "Endgame Filters": "Высокоуровневые фильтры",
  "Enter account name...": "Введите имя аккаунта...",
  "Equipment Filters": "Фильтры снаряжения",
  "Evasion": "Уклонение",
  "Every category": "Все категории",
  "Every filter of the official trade site. Nothing is searched until you press Search; nothing is bought or sent for you.":
    "Все фильтры официального торгового сайта. Ничего не ищется, пока вы не нажмёте «Искать»; за вас ничего не покупается и не отправляется.",
  "Every filter of the trade site, from this search.":
    "Все фильтры торгового сайта, начиная с этого поиска.",
  "Every kind": "Все виды",
  "Every modifier ticked here.": "Все отмеченные здесь свойства.",
  "Every option of the bulk exchange": "Все параметры массового обмена",
  "Exalted or Divine Orbs": "Сферы возвышения или божественные сферы",
  "Exalted Orb": "Сфера возвышения",
  "Exalted Orb Equivalent": "Эквивалент сфер возвышения",
  "Exchange options": "Параметры обмена",
  "Expedition": "Экспедиция",
  "Explicit": "Свойство предмета",
  "Fill the sections as on the trade site, or type in Find a filter or a modifier. The item's own value is beside a filter: click it to search at least that. Active filters are listed at the top: click one to remove it.":
    "Заполните разделы, как на торговом сайте, или введите текст в «Найти фильтр или свойство». Рядом с фильтром — значение самого предмета: щёлкните его, чтобы искать не меньше этого. Активные фильтры перечислены вверху: щёлкните один, чтобы убрать его.",
  "Find a filter or a modifier": "Найти фильтр или свойство",
  "Find an item by name": "Найти предмет по названию",
  "Fishing Rod": "Удочка",
  "Flail": "Кистень",
  "Flasks": "Флаконы",
  "Focus": "Фокус",
  "Foreseeing": "Предвидение",
  "Forgemarks & Bloodmarks": "Кузнечные и кровавые метки",
  "Forget the changes and start again from the item": "Забыть изменения и начать снова с предмета",
  "Fragments": "Фрагменты",
  "From the options": "Из настроек",
  "Gem Level": "Уровень камня",
  "Gem Sockets": "Гнёзда камня",
  "Gold Fee": "Плата золотом",
  "Helmet": "Шлем",
  "Highest first: click for the lowest first":
    "Сначала наибольшие: щёлкните, чтобы начать с наименьших",
  "Identified": "Опознанный",
  "Idol": "Идол",
  "If": "Если",
  "Includes base value and local modifiers": "включает базовое значение и местные свойства",
  "Includes base value, local modifiers, and maximum quality":
    "включает базовое значение, местные свойства и максимальное качество",
  "Includes sockets with Socket-Bound Augments": "В том числе гнёзда с неизвлекаемыми усилителями",
  "Increased Item Rarity": "Повышение редкости предметов",
  "Intelligence": "Интеллект",
  "Item": "Предмет",
  "Item Category": "Категория предмета",
  "Item Level": "Уровень предмета",
  "Item Quality": "Качество предмета",
  "Item Rarity": "Редкость предмета",
  "Item search": "Поиск предметов",
  "Kind of group": "Вид группы",
  "Kind of modifier": "Вид свойства",
  "Level": "Уровень",
  "Life Flask": "Флакон жизни",
  "Listed": "Выставлено",
  "Listing date": "Дата предложения",
  "Listing type": "Тип предложения",
  "Load 10 more": "Загрузить ещё 10",
  "Loading…": "Загрузка…",
  "Logbook": "Журнал",
  "Lowest first: click for the highest first":
    "Сначала наименьшие: щёлкните, чтобы начать с наибольших",
  "Mana Flask": "Флакон маны",
  "Map Fragment": "Фрагмент карты",
  "Maps": "Карты",
  "Meta Gem": "Мета-камень",
  "min": "мин.",
  "Minimum stock": "Минимальный запас",
  "Mirror of Kalandra": "Зеркало Каландры",
  "Miscellaneous": "Разное",
  "Modifier: {stat}": "Свойство: {stat}",
  "Modifiers go in groups: And, Not, If, Count or a weighted sum. Untick a modifier, a group or a section to keep it without applying it.":
    "Свойства объединяются в группы: «И», «Не», «Если», «Количество» или взвешенная сумма. Снимите отметку со свойства, группы или раздела, чтобы сохранить их, не применяя.",
  "Modifiers that must be in range when the item has them; an item without them stays in.":
    "Свойства, которые должны быть в диапазоне, если они есть на предмете; предмет без них остаётся.",
  "Monster Effectiveness": "Эффективность монстров",
  "Monster Rarity": "Редкость монстров",
  "Name, base or text": "Название, основа или текст",
  "No": "Нет",
  "No exchange item has these words.": "Нет предмета биржи с этими словами.",
  "No filter or modifier has these words.": "Нет фильтра или свойства с этими словами.",
  "No filter yet: every item on sale matches.":
    "Фильтров пока нет: подходит любой предмет в продаже.",
  "No item copied: an empty search": "Предмет не скопирован: пустой поиск",
  "No Listed Price": "Без установленной цены",
  "No modifier of the trade site has these words.": "Нет свойства торгового сайта с этими словами.",
  "No seller matches: ask for less stock, or accept other currencies.":
    "Ни один продавец не подходит: уменьшите запас или примите другую валюту.",
  "None of the modifiers ticked here.": "Ни одного из отмеченных здесь свойств.",
  "Not": "Не",
  "Nothing chosen yet.": "Пока ничего не выбрано.",
  "Nothing on sale matches: remove a filter, or lower a value.":
    "В продаже ничего не подходит: уберите фильтр или уменьшите значение.",
  "Offers": "Предложения",
  "Omen": "Предзнаменование",
  "One-Handed Axe": "Одноручный топор",
  "One-Handed Mace": "Одноручная булава",
  "One-Handed Sword": "Одноручный меч",
  "Only offers the seller has the stock for":
    "Только предложения, на которые у продавца есть запас",
  "Only on the trade site, with your login: live search and weighted sums. Press Trade site to open this search there.":
    "Только на торговом сайте, с вашим входом: живой поиск и взвешенные суммы. Нажмите «Торговый сайт», чтобы открыть этот поиск там.",
  "Open it with the Advanced Trading button of a price check, or with its own shortcut: it has none until you choose one in Options → Shortcuts. With no item under the cursor, the shortcut opens an empty search.":
    "Открывается кнопкой «Расширенная торговля» в проверке цены или своей горячей клавишей: она не назначена, пока вы не выберете её в «Настройки → Горячие клавиши». Если под курсором нет предмета, горячая клавиша открывает пустой поиск.",
  "Open modifier": "Свободное свойство",
  "Open prefix": "Свободный префикс",
  "Open suffix": "Свободный суффикс",
  "Opens the same search on the official trade site, in your browser":
    "Открывает тот же поиск на официальном торговом сайте в браузере",
  "Orb of Alchemy": "Сфера алхимии",
  "Orb of Annulment": "Сфера отмены",
  "Orb of Augmentation": "Сфера усиления",
  "Orb of Transmutation": "Сфера превращения",
  "Pick one, or keep the text: the trade site then searches it in the listings.":
    "Выберите из списка или оставьте текст: тогда торговый сайт ищет его в предложениях.",
  "Pinnacle Key": "Верховный ключ",
  "Press Search: 10 listings come, then 10 more on each click, up to the 100 the trade site gives. Bulk exchange searches currency and other items sold in quantity.":
    "Нажмите «Искать»: появятся 10 предложений, затем ещё по 10 на каждый щелчок, до 100, которые даёт торговый сайт. Массовый обмен ищет валюту и другие предметы, продаваемые во множестве.",
  "Price with Note": "Цена с примечанием",
  "Pseudo": "Псевдо",
  "Quarterstaff": "Боевой посох",
  "Quiver": "Колчан",
  "Regal Orb": "Сфера царей",
  "Relic": "Реликвия",
  "Reload Time": "Время перезарядки",
  "Remove every filter": "Убрать все фильтры",
  "Remove this group": "Убрать эту группу",
  "Remove this modifier": "Убрать это свойство",
  "Requirements": "Требования",
  "Restart from the item": "Начать снова с предмета",
  "Ring": "Кольцо",
  "Ritual": "Ритуал",
  "Rune": "Руна",
  "Runic Ward": "Рунический барьер",
  "Sale Type": "Тип продажи",
  "Sanctum": "Святилище",
  "Sceptre": "Скипетр",
  "Search": "Искать",
  "Search any item instead": "Искать вместо этого любой предмет",
  "Seller Account": "Аккаунт продавца",
  "Seller's note: {note}": "Заметка продавца: {note}",
  "Show more ({shown} of {total})": "Показать ещё ({shown} из {total})",
  "Skill": "Умение",
  "Skill Gem": "Камень умения",
  "Sort by": "Сортировать по",
  "Soul Core": "Ядро душ",
  "Spear": "Копьё",
  "Spirit": "Дух",
  "Stack Size": "Размер стопки",
  "Staff": "Посох",
  "Started from {item}": "Начато с предмета: {item}",
  "Strength": "Сила",
  "Support Gem": "Камень поддержки",
  "Switched off, not applied. Click to remove it":
    "Выключено, не применяется. Щёлкните, чтобы убрать",
  "Tablet": "Плитка",
  "Talisman": "Талисман",
  "Targe": "Тарджет",
  "Text": "Текст",
  "The item's value: click to search at least this":
    "Значение предмета: щёлкните, чтобы искать не меньше этого",
  "the search changed: press Search again": "поиск изменился: снова нажмите «Искать»",
  "The site's second version of the weighted sum.": "Вторая версия взвешенной суммы сайта.",
  "The trade site refused this search because it was sent without an account. Since 30 December 2026, it only accepts very light searches from visitors: about two modifiers, and no DPS. Save your trade-site login in LazyPoe2 and search again, or press Trade site: the same search opens in your browser, where you can log in.": "Торговый сайт отклонил этот поиск, потому что он отправлен без аккаунта. С 30 декабря 2026 года он принимает от гостей только очень лёгкие поиски: около двух свойств и без DPS. Сохраните вход на торговый сайт в LazyPoe2 и повторите поиск или нажмите «Торговый сайт»: тот же поиск откроется в браузере, где можно войти в аккаунт.",
  "Your saved login has most likely expired: the trade site no longer recognises it, and refused this search as if you had no account. Log in on pathofexile.com, save your new POESESSID in LazyPoe2, then search again.": "Скорее всего, срок действия сохранённого входа истёк: торговый сайт больше его не распознаёт и отклонил этот поиск, как если бы у вас не было аккаунта. Войдите на pathofexile.com, сохраните новый POESESSID в LazyPoe2 и повторите поиск.",
  "The trade site finds this search too heavy, even with your account. Untick some modifiers or filters, then search again.": "Торговый сайт считает этот поиск слишком тяжёлым даже с вашим аккаунтом. Снимите отметку с части свойств или фильтров и повторите поиск.",
  "Open the login setting": "Открыть настройку входа",
  "Already asked by its modifier, ticked below: sent only once.": "Уже запрошено его свойством, отмеченным ниже: отправляется только один раз.",
  "Since 30 December 2026, the trade site refuses most searches sent without an account: it only accepts very light ones, about two modifiers and no DPS. A login is recommended. The price check tells you when a search is refused for that, or when your saved login has expired.": "С 30 декабря 2026 года торговый сайт отклоняет большинство поисков без аккаунта: он принимает только самые лёгкие, около двух свойств и без DPS. Рекомендуется сохранить вход. Проверка цены сообщает, когда поиск отклонён по этой причине или когда срок действия сохранённого входа истёк.",
  "The trade site gives the first {n} listings of a search: narrow it to see others.":
    "Торговый сайт даёт первые предложения поиска, не больше {n}: сузьте его, чтобы увидеть другие.",
  "The trade site only answers weighted sums when you are logged in: press Trade site to run this search there, or untick the weighted group.":
    "Торговый сайт отвечает на взвешенные суммы, только когда вы вошли: нажмите «Торговый сайт», чтобы искать там, или снимите отметку с взвешенной группы.",
  "The trade site only answers weighted sums when you are logged in: set it here, then press Trade site.":
    "Торговый сайт отвечает на взвешенные суммы, только когда вы вошли: задайте её здесь, затем нажмите «Торговый сайт».",
  "The trade site's whole search in the overlay: every filter, every modifier, groups of modifiers, sort orders and the bulk exchange. Filled from the item you copied, or empty without one. Open it from the price check or give it a shortcut. It only searches when you press Search.":
    "Весь поиск торгового сайта в оверлее: все фильтры, все свойства, группы свойств, сортировка и массовый обмен. Заполняется по скопированному предмету или пуст без него. Открывается из проверки цены или горячей клавишей. Ищет, только когда вы нажимаете «Искать».",
  "Total Augment Sockets": "Всего гнёзд для усилителей",
  "Tower Shield": "Ростовой щит",
  "Trade Filters": "Торговые фильтры",
  "Trade site opens the same search in your browser. Live search and weighted sums only work there, with your login.":
    "«Торговый сайт» открывает тот же поиск в браузере. Живой поиск и взвешенные суммы работают только там, с вашим входом.",
  "Trap": "Ловушка",
  "Twice Corrupted": "Дважды осквернённый",
  "Two-Handed Axe": "Двуручный топор",
  "Two-Handed Mace": "Двуручная булава",
  "Two-Handed Sword": "Двуручный меч",
  "Type Filters": "Фильтр по типу",
  "Ultimatum Key": "Ключ Ультиматума",
  "Ultimatum Trial Hint": "Подсказка к испытанию Ультиматума",
  "Unarmed": "Без оружия",
  "Uncut Gems": "Неогранённые камни",
  "Unidentified Tier": "Неопознанный уровень",
  "Unique (Foil)": "Уникальный предмет (особый)",
  "Unique, base type, gem…": "Уникальный, основа, камень…",
  "Unrevealed": "Нераскрытый",
  "Untick to keep the group without applying it":
    "Снимите отметку, чтобы сохранить группу, не применяя её",
  "Untick to keep these filters without applying them":
    "Снимите отметку, чтобы сохранить эти фильтры, не применяя их",
  "Up to 1 Month Ago": "До 1 месяца",
  "Up to 12 Hours Ago": "Не более 12 часов назад",
  "Up to 2 Months Ago": "До 2 месяцев",
  "Up to 2 Weeks Ago": "До 2 недель",
  "Up to 3 Days Ago": "До 3 дней",
  "Up to 3 Hours Ago": "Не более 3 часов назад",
  "Up to a Day Ago": "До одного дня",
  "Up to a Week Ago": "До недели",
  "Up to an Hour Ago": "Не более часа назад",
  "Vaal": "Ваал",
  "Vaal Orb": "Сфера ваал",
  "Verisium": "Веризий",
  "Victorious": "Победный",
  "Wand": "Жезл",
  "Waystone": "Путевой камень",
  "Waystone Drop Chance": "Шанс выпадения путевого камня",
  "Waystone IIR": "Путевой камень: редкость предметов",
  "Waystone Packsize": "Путевой камень: размер групп",
  "Waystone Revives": "Путевой камень: возрождения",
  "Waystone Tier": "Уровень путевого камня",
  "Weapons": "Оружие",
  "Weight": "Вес",
  "Weighted Sum": "Взвешенная сумма",
  "Weighted sum of group {n}": "Взвешенная сумма группы {n}",
  "Weighted Sum v2": "Взвешенная сумма v2",
  "What I have": "Что у меня есть",
  "What I want": "Что мне нужно",
  "An item can't pay for itself: choose another currency under What I have, or none for any currency.":
    "Предмет не может оплачивать сам себя: выберите другую валюту в «Что у меня есть» или не выбирайте никакой, чтобы принять любую.",
  "{name} is what you want: it is left out of what you pay with.":
    "{name} — это то, что вам нужно: в оплату оно не входит.",
  "Missing for now: {list}. Items of these categories show no price. LazyPoe2 asks for them again later.":
    "Пока не хватает: {list}. Предметы этих категорий без цены. LazyPoe2 запросит их снова позже.",
  "The last refresh was incomplete ({list}): the earlier prices stay. LazyPoe2 asks again later.":
    "Последнее обновление было неполным ({list}): остаются прежние цены. LazyPoe2 запросит их снова позже.",
  "poe.ninja didn't answer. LazyPoe2 asks again later.":
    "poe.ninja не ответил. LazyPoe2 запросит цены снова позже.",
  "Lineage Support Gems": "Династические камни поддержки",
  "Forgemarks": "Кузнечные метки",
  "With nothing here, sellers asking for any currency are shown.":
    "Если здесь ничего нет, показаны продавцы, принимающие любую валюту.",
  "Wombgift": "Дар утробы",
  "Yes": "Да",
  "{league} (from the options)": "{league} (из настроек)",
  "{n} modifiers in all: type more words, or add one from a group, under Modifiers.":
    "Всего свойств: {n}. Введите больше слов или добавьте свойство из группы в разделе «Свойства».",
  "{n} of your own left out": "исключено ваших: {n}",
  "{shown} of the first {ids} loaded.": "{shown} из первых загруженных: {ids}.",
  "1 step": "1 шаг",
  "Back to the copied item": "Назад к скопированному предмету",
  "Delete {name}?": "Удалить {name}?",
  "Deleted: {name}": "Удалено: {name}",
  "Find a saved entry": "Найти сохранённую запись",
  "Item saved": "Предмет сохранён",
  "Leave this craft? What is shown now isn't saved and will be lost.":
    "Покинуть этот крафт? То, что показано сейчас, не сохранено и будет потеряно.",
  "Leave without saving": "Выйти без сохранения",
  "Name": "Название",
  "New name": "Новое название",
  "No item copied: open a saved craft above, or put the cursor over an item in the game and press the shortcut again.":
    "Предмет не скопирован: откройте сохранённый крафт выше или наведите курсор на предмет в игре и нажмите горячую клавишу ещё раз.",
  "not known yet": "пока неизвестно",
  "Nothing saved yet. What you save stays on this computer, in LazyPoe2's own file.":
    "Пока ничего не сохранено. То, что вы сохраните, остаётся на этом компьютере, в собственном файле LazyPoe2.",
  "Open": "Открыть",
  "Open without saving": "Открыть без сохранения",
  "Open {name}? What is shown now isn't saved and will be lost.":
    "Открыть {name}? То, что показано сейчас, не сохранено и будет потеряно.",
  "Opened: {name}": "Открыто: {name}",
  "Rename": "Переименовать",
  "Replace": "Заменить",
  "Replace what it holds with what is shown now": "Заменить сохранённое тем, что показано сейчас",
  "Replace what {name} holds with what is shown now?":
    "Заменить содержимое {name} тем, что показано сейчас?",
  "Replaced: {name}": "Заменено: {name}",
  "Required Level": "Требуемый уровень",
  "Reset to the saved item": "Вернуть сохранённый предмет",
  "Saved crafts and trades in the file: {n}. They are added to yours, which stay as they are.":
    "Сохранённых крафтов и поисков в файле: {n}. Они добавляются к вашим, которые остаются прежними.",
  "Saved crafts, at the top: Save keeps the item, every step and what you marked, under a name. Open one to go on with it, without copying the item again; its cost follows the current prices. With no item under the cursor, the shortcut opens this list.":
    "Сохранённые крафты, вверху: «Сохранить» запоминает под названием предмет, все шаги и ваши отметки. Откройте один, чтобы продолжить, не копируя предмет заново; стоимость следует за текущими ценами. Если под курсором нет предмета, горячая клавиша открывает этот список.",
  "Saved trade: {name} (league: {league}). Press Search to run it.":
    "Сохранённый поиск: {name} (лига: {league}). Нажмите «Искать», чтобы запустить его.",
  "Saved trades, at the top: Save keeps the whole form under a name. Open one to fill the form again; nothing is searched until you press Search. The league is the one of your options, unless you had chosen another one in the form.":
    "Сохранённые поиски, вверху: «Сохранить» запоминает под названием всю форму. Откройте один, чтобы заполнить её снова; ничего не ищется, пока вы не нажмёте «Искать». Лига берётся из ваших настроек, если вы не выбрали в форме другую.",
  "Saved: {name}": "Сохранено: {name}",
  "The league saved with this trade, {league}, is no longer listed: choose another one before you search.":
    "Лиги, сохранённой с этим поиском ({league}), больше нет в списке: выберите другую, прежде чем искать.",
  "The saved file is damaged and has no copy: it is kept as saved.broken.json, and the list starts again.":
    "Файл сохранений повреждён, и копии нет: он оставлен как saved.broken.json, а список начинается заново.",
  "The saved file was damaged: this is the copy made before its last change. The damaged file is kept as saved.broken.json.":
    "Файл сохранений был повреждён: это копия, сделанная до последнего изменения. Повреждённый файл оставлен как saved.broken.json.",
  "Your saved crafts and trades are exported with the settings. Imported, they are added to the ones already there.":
    "Ваши сохранённые крафты и поиски экспортируются вместе с настройками. При импорте они добавляются к уже имеющимся.",
  "Your saved crafts and trades are in it too, unless you export only the profiles.":
    "Ваши сохранённые крафты и поиски тоже в нём, если вы не экспортируете только профили.",
  "{name} can't be opened: what it holds can't be read. It stays in the list, and nothing else changed.":
    "{name} нельзя открыть: содержимое не читается. Запись остаётся в списке, больше ничего не изменилось.",
  "{n} damaged entries of the file can't be shown. They are kept in it.":
    "Повреждённых записей файла, которые нельзя показать: {n}. Они в нём сохранены.",
  "{n} steps": "{n} {n|шаг|шага|шагов}",
  "{price}, some prices missing": "{price}, некоторых цен нет",
  "Filters no longer on the trade site, or that can't be read, are left out: {names}.":
    "Фильтры, которых больше нет на торговом сайте или которые не читаются, пропущены: {names}.",
  "Its listing type is no longer on the trade site: the one of your options is used.":
    "Этого типа предложения больше нет на торговом сайте: используется тип из ваших настроек.",
  "Its sort order can no longer be used: sorted by price.":
    "Эту сортировку больше нельзя использовать: сортировка по цене.",
  "No longer among LazyPoe2's methods: {names}. The steps already done with them are kept as saved.":
    "Больше нет среди методов LazyPoe2: {names}. Уже сделанные с ними шаги остаются такими, как сохранены.",
  "No longer among the trade site's modifiers, so switched off: {names}.":
    "Больше нет среди свойств торгового сайта, поэтому выключено: {names}.",
  "No longer on the bulk exchange, left out: {names}.":
    "Больше нет в массовом обмене, пропущено: {names}.",
  "Saved by a newer LazyPoe2: what this version doesn't know is left out.":
    "Сохранено более новой версией LazyPoe2: то, чего эта версия не знает, пропущено.",
  "Saved crafts": "Сохранённые крафты",
  "Saved trades": "Сохранённые поиски",
  "Step {n} can't be read: this craft stops before it.":
    "Шаг {n} не читается: крафт останавливается перед ним.",
  "The method being prepared, {name}, is no longer in LazyPoe2.":
    "Подготовленного метода ({name}) больше нет в LazyPoe2.",
  "The starting item can't be read: this craft opens on the item after step {n}.":
    "Исходный предмет не читается: крафт открывается на предмете после шага {n}.",
  "This can't be saved: it has no name.": "Это нельзя сохранить: нет названия.",
  "This saved entry is no longer there.": "Этой сохранённой записи больше нет.",
  "{name} is no longer in the trade site's item names: the search may be refused or find nothing.":
    "{name}: этого названия больше нет среди предметов торгового сайта, поиск может быть отклонён или ничего не найти.",
  "{n} modifiers of the item can't be read: they are left out.":
    "Свойств предмета, которые не читаются: {n}. Они пропущены.",
  "{n} modifiers or groups can't be read: they are left out.":
    "Свойств или групп, которые не читаются: {n}. Они пропущены.",
  "Uniques it can be": "Каким уникальным он может быть",
  "The uniques the trade site lists on this base ({date}). LazyPoe2 can't tell which one it is, nor how likely each one is, and the list may be incomplete.": "Уникальные предметы с этой базой в списке торгового сайта ({date}). LazyPoe2 не может определить, какой из них ваш и насколько вероятен каждый, а список может быть неполным.",
  "An old version, marked legacy by the trade site": "Старая версия, отмеченная торговым сайтом как legacy",
  "legacy": "старая версия",
  "Searches the trade site for identified copies of {name}. It counts towards the site's limit.": "Ищет на торговом сайте опознанные экземпляры: {name}. Поиск учитывается в лимите сайта.",
  "Shown": "Показано",
  "Prices of identified copies of {name}: your item may be another unique.": "Цены опознанных экземпляров: {name}. Ваш предмет может оказаться другим уникальным.",
  "Back to the unidentified item": "Назад к неопознанному предмету",
  "{name}, identified copies": "{name}, опознанные экземпляры",
  "Unidentified items of this base": "Неопознанные предметы с этой базой",
  "No identified copy of this unique is listed with these filters. Remove a filter, or choose another listing type in Options → Price check.": "С этими фильтрами нет в продаже ни одного опознанного экземпляра этого уникального предмета. Уберите фильтр или выберите другой тип объявлений в разделе «Настройки → Проверка цены».",
  "An unidentified unique: the uniques the trade site lists on its base are shown. Press Price next to one to search identified copies of it; nothing is searched before you press. LazyPoe2 can't tell which one your item is, and the list may be incomplete. “Back to the unidentified item” shows its own prices again.": "Неопознанный уникальный предмет: показаны уникальные предметы с его базой из списка торгового сайта. Нажмите «Цена» рядом с одним из них, чтобы найти его опознанные экземпляры; до нажатия ничего не ищется. LazyPoe2 не может определить, какой из них ваш, а список может быть неполным. «Назад к неопознанному предмету» снова показывает его собственные цены.",
  "Rounded too much": "Округление слишком велико",
  "Rounding changes a price by more than 5%: see the stack below.": "Округление меняет цену более чем на 5%: смотрите стопку ниже.",
  "Rounding changes a price by more than 5%: copy a larger stack to compare it.": "Округление меняет цену более чем на 5%: скопируйте стопку побольше, чтобы сравнить.",
  "Sorted by {stat}, highest first: not by price, so the first listings are not the cheapest.": "Сортировка: {stat}, сначала наибольшие. Это не сортировка по цене, поэтому первые предложения не самые дешёвые.",
  "Sorted by {stat}, lowest first: not by price, so the first listings are not the cheapest.": "Сортировка: {stat}, сначала наименьшие. Это не сортировка по цене, поэтому первые предложения не самые дешёвые.",
  "Lists them by price again, cheapest first. Searches the trade site again, unless that order was answered in the last 2 minutes.": "Снова показывает их по цене, сначала самые дешёвые. Повторяет поиск на торговом сайте, если этот порядок не был получен за последние 2 минуты.",
  "Back to price order": "Вернуть сортировку по цене",
  "Highest first. Click: lowest first.": "Сначала наибольшие. Щелчок: сначала наименьшие.",
  "Lowest first. Click: back to price order.": "Сначала наименьшие. Щелчок: вернуть сортировку по цене.",
  "Click: highest first.": "Щелчок: сначала наибольшие.",
  "Each click searches the trade site again, unless the same order was answered in the last 2 minutes.": "Каждый щелчок повторяет поиск на торговом сайте, если тот же порядок не был получен за последние 2 минуты.",
  "Physical DPS at 20% quality": "Физический УВС при качестве 20%",
  "Evasion Rating at 20% quality": "Уклонение при качестве 20%",
  "Energy Shield at 20% quality": "Энергетический щит при качестве 20%",
  "On a listing opened with the eye, click a modifier, or its damage, critical hit chance, attacks per second, evasion or energy shield line: the listings are searched again, highest value first. Click again for the lowest first, a third time for the price order; an arrow marks the line sorted. While they aren't sorted by price, a note says the first listings aren't the cheapest. A line without a value (“No Physical Damage”) can't be clicked. Physical DPS, evasion and energy shield are sorted at 20% quality, as the trade site counts them. An order clicked again within 2 minutes sends nothing. Advanced Trading does the same, and its Sort by list follows.": "В лоте, открытом кнопкой с глазом, щёлкните по свойству или по строке урона, шанса критического удара, атак в секунду, уклонения или энергетического щита: предложения ищутся заново, сначала с наибольшим значением. Щёлкните ещё раз, чтобы начать с наименьшего, и в третий раз, чтобы вернуть сортировку по цене; стрелка отмечает выбранную строку. Пока сортировка не по цене, примечание напоминает, что первые предложения не самые дешёвые. Строку без значения («Нет физического урона») выбрать нельзя. Физический УВС, уклонение и энергетический щит сортируются при качестве 20%, как их считает торговый сайт. Повторный выбор того же порядка в течение 2 минут ничего не отправляет. Расширенная торговля работает так же, и её список «Сортировать по» меняется вместе с ней.",
  "Does nothing yet: choose a key or a mouse button.": "Пока ничего не делает: выберите клавишу или кнопку мыши.",
  "While the game is in front, it no longer receives {key}, even when you type in its chat. Add Ctrl or Alt to avoid that.": "Пока игра на переднем плане, она больше не получает {key}, даже когда вы пишете в её чате. Чтобы этого избежать, добавьте Ctrl или Alt.",
  "On": "Вкл.",
  "They are exported with your settings, as you typed them. Imported, they arrive turned off: read each one before turning it on.": "Они экспортируются вместе с настройками в том виде, в каком вы их ввели. После импорта они выключены: прочтите каждую запись, прежде чем её включить.",
  "One command or message, on one line: type it again.": "Одна команда или одно сообщение, в одну строку: введите заново.",
  "Does nothing yet: type a command or a message.": "Пока ничего не делает: введите команду или сообщение.",
  "Does nothing: a command has its name right after /, such as /kills.": "Ничего не делает: имя команды идёт сразу после /, например /kills.",
  "Does nothing: a command or a message has {n} characters at most.": "Ничего не делает: в команде или сообщении может быть не больше {n} символов.",
  "A public message: everyone in that chat can read it.": "Публичное сообщение: его могут прочитать все в этом чате.",
  "A message, not a command: it goes to the channel open in the game's chat, where everyone may read it.": "Сообщение, а не команда: оно уходит в канал, открытый в чате игры, где его, возможно, прочитают все.",
  "{key} can't send a command or a message: LazyPoe2 presses it itself to send them. Pick another key.": "{key} не может отправлять команду или сообщение: LazyPoe2 сам нажимает её при отправке. Выберите другую клавишу.",
  "One key press sends one command or message: paste a single line.": "Одно нажатие отправляет одну команду или одно сообщение: вставьте одну строку.",
  "Your own commands and messages": "Ваши команды и сообщения",
  "Type a command of the game's chat, such as /kills, or a message, such as thanks, and give it a key or a mouse button. One press sends it once, only while the game is in front; holding the key doesn't repeat it. LazyPoe2 doesn't check that the game knows the command.": "Введите команду чата игры, например /kills, или сообщение, например «спасибо», и назначьте клавишу или кнопку мыши. Одно нажатие отправляет текст один раз и только пока игра на переднем плане; удерживание клавиши его не повторяет. LazyPoe2 не проверяет, знает ли игра эту команду.",
  "A message goes to the channel open in the game's chat, and everyone there may read it. To choose the channel, start it with % for your party, & for your guild, # for global chat, $ for trade chat, or @ and a character's name for a whisper.": "Сообщение уходит в канал, открытый в чате игры, и там его, возможно, прочитают все. Чтобы выбрать канал, начните его с % (ваша группа), & (ваша гильдия), # (глобальный чат), $ (торговый чат) или с @ и имени персонажа (личное сообщение).",
  "Add a command or message": "Добавить команду или сообщение",
  "{n} commands and messages at most: delete one to add another.": "Не больше {n} команд и сообщений: удалите что-нибудь, чтобы добавить ещё.",
  "Could not save your commands and messages. Try again.": "Не удалось сохранить команды и сообщения. Попробуйте ещё раз.",
  "Exported with your settings, as you typed them. Imported ones arrive turned off: read each one before turning it on.": "Экспортируются вместе с настройками в том виде, в каком вы их ввели. Импортированные выключены: прочтите каждую запись, прежде чем её включить.",
  "/kills or thanks": "/kills или спасибо",
  "Command or message": "Команда или сообщение",
  "Delete this command or message?": "Удалить эту команду или сообщение?",
  "Your own chat commands and messages are in it as you typed them, player names included.": "Ваши команды и сообщения чата входят в него в том виде, в каком вы их ввели, вместе с именами игроков.",
  "Chat commands and messages in the file: {n}. They arrive turned off: read each one in Options → Chat commands before turning it on.": "Команд и сообщений чата в файле: {n}. Они будут выключены: прочтите каждую запись в «Настройки → Команды чата», прежде чем её включить.",
  "Your own chat commands and messages": "Ваши команды и сообщения чата",
  "Optional: in Options → Chat commands, give a command such as /kills, or a message such as thanks, a key or a mouse button. One press sends it once, only while the game is in front. A message can be public.": "По желанию: в «Настройки → Команды чата» назначьте клавишу или кнопку мыши команде, например /kills, или сообщению, например «спасибо». Одно нажатие отправляет текст один раз и только пока игра на переднем плане. Сообщение может быть публичным.",
  "Options → Chat commands → Add a command or message: type it as in the game, then choose its main key, and an alternate one if you like (mouse buttons work too). A command starts with /; anything else is a message.": "Настройки → Команды чата → Добавить команду или сообщение: введите текст как в игре, затем выберите основную клавишу и, если нужно, дополнительную (кнопки мыши тоже подходят). Команда начинается с /; всё остальное — сообщение.",
  "One press sends one command or message, once, and only while the game is in front: several on one key, or one repeated while the key is held, aren't possible.": "Одно нажатие отправляет одну команду или одно сообщение, один раз и только пока игра на переднем плане: несколько на одной клавише или повтор при удерживании невозможны.",
  "Without a key, or with a text that can't be sent, it does nothing, and a line under it says why. On and Off keep its text and its keys.": "Без клавиши или с текстом, который нельзя отправить, ничего не происходит, и строка ниже объясняет почему. При переключении «Вкл.» и «Выкл.» текст и клавиши сохраняются.",
  "Your own command or message": "Ваша команда или сообщение",
  "another chat command or message is being sent": "отправляется другая команда или сообщение чата",
  "Quality and sockets": "Качество и гнёзда",
  "exceptional": "исключительное",
  "Above {n}%, the usual maximum for this item.": "Выше {n}% — обычного максимума для этого предмета.",
  "This type of item usually has {n} at most.": "У предметов этого типа обычно не больше {n}.",
  "It may come from the corruption.": "Возможно, это результат осквернения.",
  "No listing passes all of these filters together. Untick or lower one, then press Search prices.": "Ни одно предложение не проходит все эти фильтры сразу. Снимите отметку с одного из них или уменьшите его, затем нажмите «Найти цены».",
  "A normal or magic item you can still craft is searched from its own item level, which decides the modifiers it can get. If it is exceptional (quality above the usual 20%, or more sockets than its type usually has), that quality or number of sockets is ticked too. Untick or change any of them.": "Обычный или волшебный предмет, который ещё можно крафтить, ищется начиная с его собственного уровня предмета: от него зависят возможные свойства. Если предмет исключительный (качество выше обычных 20% или больше гнёзд, чем обычно у этого типа), это качество или число гнёзд тоже отмечено. Любую отметку можно снять или изменить.",
  "Rare, unique, corrupted, mirrored and sanctified items: what is exceptional is marked, not ticked.": "Редкие, уникальные, осквернённые, отражённые и освящённые предметы: на исключительное указывает пометка, но в поиске оно не отмечено.",
  "When nothing is listed, the filters the search used are shown: untick or lower one, then press Search prices. LazyPoe2 doesn't send another search by itself.": "Когда предложений нет, показаны фильтры, с которыми шёл поиск: снимите отметку с одного или уменьшите его, затем нажмите «Найти цены». Сам LazyPoe2 другой поиск не отправляет.",
  "Reveal at the Well of Souls": "Раскрыть у Колодца душ",
  "Mark all of these:": "Пометьте все эти:",
  "End of the recipe": "Рецепт завершён",
  "This item is lost for the recipe": "Для рецепта этот предмет потерян",
  "Step {n} of {total}": "Шаг {n} из {total}",
  "Guided recipes": "Рецепты с подсказками",
  "Ring, Energy Shield helmet, body armour: LazyPoe2 reads the item and says the next step.": "Кольцо, шлем с энергетическим щитом, нательный доспех: LazyPoe2 читает предмет и говорит следующий шаг.",
  "Suits this item": "Подходит этому предмету",
  "Made for {what}": "Рассчитан на {what}",
  "Tick the modifiers you accept, each with the worst tier. The recipe looks for any of them, three prefixes and three suffixes at most.": "Отметьте свойства, которые вас устраивают, и худший тир для каждого. Рецепт ищет любые из них: не больше трёх префиксов и трёх суффиксов.",
  "Bones only": "Только от костей",
  "Accept another prefix…": "Принять ещё один префикс…",
  "Accept another suffix…": "Принять ещё один суффикс…",
  "Accepted": "Принято",
  "Not in your choice": "Не из выбранных вами",
  "If you want:": "По желанию:",
  "Adapted from a Reddit post by {author}.": "По мотивам поста на Reddit, автор: {author}.",
  "Adapted from a Reddit post by a player of the community.": "По мотивам поста одного из игроков сообщества на Reddit.",
  "Open the post": "Открыть пост",
  "Omen of Catalysing Exaltation consumes the catalyst quality to make modifiers of that type more likely. By how much isn't established.": "Предзнаменование катализованного возвышения расходует качество от катализатора, чтобы свойства этого типа выпадали чаще. Насколько чаще, не установлено.",
  "Not confirmed: whether the catalyst quality also helps the second modifier Omen of Greater Exaltation adds.": "Не подтверждено: помогает ли качество от катализатора и второму свойству, которое добавляет Предзнаменование великого возвышения.",
  "Better tiers only (level {min} or more), for a higher price. Worth it when the item is already good.": "Только лучшие тиры (уровень {min} или выше), но дороже. Стоит того, когда предмет уже хорош.",
  "Better tiers only (level {min} or more), for a higher price. It can't give {n} of the modifiers still missing.": "Только лучшие тиры (уровень {min} или выше), но дороже. Не может дать часть недостающих свойств: {n}.",
  "A modifier you accept.": "Свойство, которое вас устраивает.",
  "Go on: modifiers you don't want can be marked together at the end.": "Продолжайте: ненужные свойства можно будет пометить все вместе в конце.",
  "The results are random, Fractured and there for good. A Fractured item can't be marked again: mark all of these now, in one pass.": "Результаты случайны, расколоты и остаются навсегда. Предмет с расколотым свойством нельзя пометить снова: пометьте всё сейчас, за один раз.",
  "The recipe has no safe advice for the item as it is now. Go on by hand below: the plan follows as soon as the item changes.": "Для предмета в его нынешнем виде у рецепта нет надёжного совета. Продолжайте вручную ниже: план вернётся, как только предмет изменится.",
  "Cheaper, but it can give lower tiers.": "Дешевле, но может дать более низкие тиры.",
  "The recipe begins with a Magic ring that has a flat damage prefix and a suffix you accept.": "Рецепт начинается с волшебного кольца, у которого есть префикс с фиксированным уроном и устраивающий вас суффикс.",
  "The recipe begins with a Magic helmet that has flat or % Energy Shield, and a suffix you accept.": "Рецепт начинается с волшебного шлема, у которого есть энергетический щит (числом или в %) и устраивающий вас суффикс.",
  "The recipe begins with a Magic body armour that has % Armour or Evasion, and the suffix that uses it.": "Рецепт начинается с волшебного нательного доспеха, у которого есть % брони или уклонения и суффикс, который их использует.",
  "Buying one that already has both can cost less than looking for them: compare the prices first.": "Купить предмет, где уже есть и то и другое, может быть дешевле, чем добывать их: сначала сравните цены.",
  "Remove the result with an Orb of Annulment and try again, or take another base.": "Уберите результат сферой отмены и попробуйте снова или возьмите другую основу.",
  "A Fractured modifier you don't want can't be removed: start again with another base.": "Ненужное расколотое свойство нельзя удалить: начните заново с другой основой.",
  "Cheaper, but either modifier can go.": "Дешевле, но может уйти любое из двух свойств.",
  "A modifier you don't want takes the place of one the recipe begins with.": "Ненужное свойство занимает место одного из тех, с которых начинается рецепт.",
  "Only the unwanted modifier goes.": "Уйдёт только ненужное свойство.",
  "A free slot to try again.": "Свободное место для новой попытки.",
  "If the wrong modifier goes, look for it again, or take another base.": "Если уйдёт не то свойство, добудьте его снова или возьмите другую основу.",
  "A Greater Essence makes the item Rare and always adds the same modifier: a sure suffix.": "Большая сущность делает предмет редким и всегда добавляет одно и то же свойство: гарантированный суффикс.",
  "Rarity is the one taken here: resistances can still come later.": "Здесь берётся редкость предметов: сопротивления ещё могут прийти позже.",
  "The item already has Rarity as a suffix, so a resistance is taken instead.": "У предмета уже есть редкость предметов в суффиксе, поэтому вместо неё берётся сопротивление.",
  "A Rare item with one more suffix you accept.": "Редкий предмет с ещё одним устраивающим вас суффиксом.",
  "Nothing is left to luck here: only the value varies.": "Здесь нет места случаю: меняется только значение.",
  "No Greater Essence gives a suffix you accept on this item: a Regal Orb makes it Rare with a random modifier.": "Ни одна большая сущность не даёт этому предмету устраивающий вас суффикс: сфера царей сделает его редким со случайным свойством.",
  "Leaves out the lowest level modifiers, for a higher price.": "Исключает свойства самого низкого уровня, но дороже.",
  "A bone adds a hidden modifier: once it is revealed, you pick among the options offered instead of taking a random one.": "Кость добавляет скрытое свойство: при раскрытии вы выбираете из предложенных вариантов, а не получаете случайное.",
  "Omen of Sinistral Necromancy keeps it to the prefixes: without it, a suffix slot could be used.": "Предзнаменование некромантии левши ограничивает её префиксами: без него может быть занято место суффикса.",
  "Omen of Dextral Necromancy keeps it to the suffixes: without it, a prefix slot could be used.": "Предзнаменование некромантии правши ограничивает её суффиксами: без него может быть занято место префикса.",
  "The defence prefix still missing, once revealed.": "Недостающий защитный префикс, когда свойство будет раскрыто.",
  "An item takes one Desecrated modifier only: if no option suits, pick any and go on.": "На предмете бывает только одно очернённое свойство: если ни один вариант не подходит, выберите любой и продолжайте.",
  "Lets you reroll the options once. The item has modifiers you don't want: weigh the price first.": "Позволяет один раз сменить варианты. На предмете есть ненужные вам свойства: сначала прикиньте цену.",
  "Lets you reroll the options once. The rest of the item suits you: this is when it is worth the most.": "Позволяет один раз сменить варианты. Остальное на предмете вас устраивает: сейчас это полезнее всего.",
  "Reveal it before marking anything. Whether an item with a hidden modifier can be marked isn't confirmed, and a bad result can then be marked with the others.": "Раскройте его, прежде чем что-либо помечать. Не подтверждено, можно ли пометить предмет со скрытым свойством, а плохой результат тогда можно будет пометить вместе с остальными.",
  "The best defence prefix offered, one the item doesn't have.": "Лучший из предложенных защитных префиксов, которого на предмете ещё нет.",
  "Pick any option: it can be marked with the others at the end.": "Выберите любой вариант: его можно будет пометить вместе с остальными в конце.",
  "Instead of the orb: you pick among the options offered, once revealed.": "Вместо сферы: при раскрытии вы выбираете из предложенных вариантов.",
  "There is a free slot for a modifier you accept.": "Есть свободное место для устраивающего вас свойства.",
  "Without the catalyst: cheaper, but nothing helps the type you want.": "Без катализатора: дешевле, но ничто не помогает нужному типу.",
  "Life is the prefix to look for first.": "Здоровье — префикс, который нужно искать первым.",
  "This catalyst suits a modifier still missing on this side.": "Этот катализатор подходит свойству, которого ещё не хватает на этой стороне.",
  "Use it until the quality is {n}%: it takes several. The next step spends that quality.": "Применяйте его, пока качество не станет {n}%: понадобится несколько. Следующий шаг расходует это качество.",
  "The quality already on the ring is replaced.": "Качество, которое уже есть на кольце, заменяется.",
  "{n}% quality of this type.": "{n}% качества этого типа.",
  "Adds two modifiers with one orb, as in the post.": "Добавляет два свойства одной сферой, как в посте.",
  "LazyPoe2 can't read the type of this quality in the game's language: check that it comes from the right catalyst.": "LazyPoe2 не может прочитать тип этого качества на языке игры: проверьте, что оно от нужного катализатора.",
  "Omen of Sinistral Exaltation keeps the orb to the prefixes.": "Предзнаменование возвышения левши ограничивает сферу префиксами.",
  "Omen of Dextral Exaltation keeps the orb to the suffixes.": "Предзнаменование возвышения правши ограничивает сферу суффиксами.",
  "Life, at a tier you accept. Another prefix you accept is fine too.": "Здоровье на тире, который вас устраивает. Другой устраивающий вас префикс тоже подойдёт.",
  "The plan tries again while a slot is free on this side.": "План пробует снова, пока на этой стороне есть свободное место.",
  "Reveal it first instead when a defence prefix is still missing: you then know what is left for the orb to add.": "Лучше сначала раскройте его, если ещё не хватает защитного префикса: тогда будет ясно, что осталось добавить сфере.",
  "With Omen of Greater Exaltation, one orb adds two modifiers: both sides still have a free slot.": "С Предзнаменованием великого возвышения одна сфера добавляет два свойства: на обеих сторонах ещё есть место.",
  "Removes the Desecrated modifier and nothing else: another bone can then be used.": "Удаляет очернённое свойство и ничего больше: после этого можно использовать ещё одну кость.",
  "LazyPoe2 can't read {n} of the modifiers: check them yourself.": "LazyPoe2 не может прочитать часть свойств ({n}): проверьте их сами.",
  "Better tiers only, for a higher price.": "Только лучшие тиры, но дороже.",
  "Cheaper, but it can give low tiers.": "Дешевле, но может дать низкие тиры.",
  "A gamble, and your choice: compare what the item is worth now with the price of the marks. If it suits you as it is, stop here.": "Это риск, и решать вам: сравните нынешнюю стоимость предмета с ценой меток. Если он устраивает вас таким, остановитесь здесь.",
  "The item still misses what the recipe is built around: this is its last chance.": "Предмету всё ещё не хватает того, на чём держится рецепт: это его последний шанс.",
  "Modifiers you accept in place of the marked ones. A marked prefix stays a prefix, a suffix a suffix.": "Устраивающие вас свойства вместо помеченных. Помеченный префикс остаётся префиксом, а суффикс — суффиксом.",
  "The item keeps what it got: nothing in the recipe changes a Fractured modifier.": "Предмет сохранит то, что получил: ничто в рецепте не меняет расколотое свойство.",
  "The ring has no flat damage or Life you accept, and nothing in the recipe can add one any more.": "На кольце нет устраивающих вас фиксированного урона или здоровья, и рецепт уже не может их добавить.",
  "The helmet has no Energy Shield prefix you accept, and nothing in the recipe can add one any more.": "На шлеме нет устраивающего вас префикса энергетического щита, и рецепт уже не может его добавить.",
  "The body armour misses its defence prefix or the suffix that uses it, and nothing in the recipe can add it any more.": "Нательному доспеху не хватает защитного префикса или суффикса, который его использует, и рецепт уже не может их добавить.",
  "Raises the values of the modifiers of its type: {n} of yours. It replaces another type of quality.": "Повышает значения свойств своего типа (у вас таких: {n}). Заменяет качество другого типа.",
  "Quality first: it raises the defences, up to 20%.": "Сначала качество: оно повышает защиту, до 20%.",
  "In a socket: more Armour, Evasion and Energy Shield. Greater and Perfect ones give more.": "В гнездо: больше брони, уклонения и энергетического щита. Большие и безупречные руны дают больше.",
  "At the very end only: it goes above the maximum quality, but it can Corrupt the item, which can't be crafted any more after that.": "Только в самом конце: он поднимает качество выше максимума, но может осквернить предмет, и тогда крафтить его уже нельзя.",
  "The recipe ends here. Some modifiers aren't ones you asked for, and it has nothing left that would help.": "Рецепт на этом заканчивается. Некоторые свойства не те, что вы просили, но помочь ему больше нечем.",
  "The recipe ends here: it has nothing left to add.": "Рецепт на этом заканчивается: добавлять больше нечего.",
  "What is left is optional: compare each price with what it brings.": "Остальное — по желанию: сравните каждую цену с тем, что она даёт.",
  "any ring": "любое кольцо",
  "Energy Shield helmet": "Шлем с энергетическим щитом",
  "a helmet with Energy Shield only": "шлем только с энергетическим щитом",
  "Armour or evasion body armour": "Нательный доспех с бронёй или уклонением",
  "a body armour with Armour only, or Evasion only": "нательный доспех только с бронёй или только с уклонением",
  "No recipe suits this item: they are for rings, helmets with Energy Shield only, and body armours with Armour only or Evasion only.": "Для этого предмета рецепта нет: они рассчитаны на кольца, шлемы только с энергетическим щитом и нательные доспехи только с бронёй или только с уклонением.",
  "The recipes need a Normal, Magic or Rare item.": "Для рецептов нужен обычный, волшебный или редкий предмет.",
  "This recipe isn't for this item.": "Этот рецепт не для этого предмета.",
  "Modifiers ticked that this item can't have at the tiers accepted: {n}. Accept lower tiers, or untick them.": "Отмеченные свойства, которых на этом предмете не может быть на принятых тирах: {n}. Примите более низкие тиры или снимите отметки.",
  "Tick at least one flat damage or Life prefix: the recipe is built around them.": "Отметьте хотя бы один префикс фиксированного урона или здоровья: на них держится рецепт.",
  "Tick at least one Energy Shield prefix: the recipe is built around them.": "Отметьте хотя бы один префикс энергетического щита: на них держится рецепт.",
  "Tick the suffix that uses the item's Armour or Evasion, and at least one Armour or Evasion prefix: the recipe is built around them.": "Отметьте суффикс, который использует броню или уклонение предмета, и хотя бы один префикс брони или уклонения: на них держится рецепт.",
  "Item level {level}: T1 is out of reach for {n} of the modifiers ticked. It takes level {need} to have them all.": "Уровень предмета {level}: T1 недоступен для части отмеченных свойств ({n}). Чтобы были доступны все, нужен уровень {need}.",
  "Every crafting method in one place, by family, with a search: what works on the item, why not, and its possible results. Chain steps on a simulated copy with their cost. Method 1 and the guided recipes (ring, Energy Shield helmet, body armour), experimental, tell you the next step towards the item you want. Open it with the hammer on an item or in its price check, or give it a shortcut. Nothing is crafted in the game.": "Все методы крафта в одном месте, по семействам и с поиском: что действует на предмет, почему нет и какие результаты возможны. Выстраивайте шаги на симулированной копии и смотрите их стоимость. Метод 1 и рецепты с подсказками (кольцо, шлем с энергетическим щитом, нательный доспех), экспериментальные, говорят следующий шаг к нужному вам предмету. Открывается кнопкой с молотом на предмете или в проверке цены, либо горячей клавишей. В игре ничего не создаётся.",
  "Guided recipes (experimental): one for rings, one for helmets with Energy Shield only, one for body armours with Armour only or Evasion only. Tick the modifiers you accept and their worst tier, then Guide me: LazyPoe2 reads the item, even one already begun, and says the next step, why, its omens and what to do if it fails. Prices and gambles stay your choice, and what isn't confirmed says so. Marking at the Reforging Bench is for good, and comes only once.": "Рецепты с подсказками (экспериментально): один для колец, один для шлемов только с энергетическим щитом, один для нательных доспехов только с бронёй или только с уклонением. Отметьте устраивающие вас свойства и худший тир каждого, затем нажмите «Вести меня»: LazyPoe2 читает предмет, даже уже начатый, и говорит следующий шаг, почему он нужен, какие нужны предзнаменования и что делать при неудаче. Цены и риск остаются за вами, а о неподтверждённом сказано прямо. Метки на верстаке для перековки ставятся навсегда и только один раз.",
  "Not revealed yet": "Ещё не раскрыто",
  "Not recognised": "Не распознано",
  "Needs item level {need}": "Нужен уровень предмета {need}",
  "The item's Fractured one is T{tier}": "Расколотое на предмете — T{tier}",
  "Not on this base": "Не бывает на этой основе",
  "Desecrated-only: FINAL MOD only": "Только очернением: лишь FINAL MOD",
  "Already {slot}": "Уже выбрано: {slot}",
  "Excluded by {slot}": "Исключено из-за {slot}",
  "Excluded by the item's Fractured modifier": "Исключено расколотым свойством предмета",
  "Prefixes full: {max} at most": "Префиксы заполнены: не больше {max}",
  "Suffixes full: {max} at most": "Суффиксы заполнены: не больше {max}",
  "Prefixes full: the item's Fractured one takes a place": "Префиксы заполнены: расколотый на предмете занимает место",
  "Suffixes full: the item's Fractured one takes a place": "Суффиксы заполнены: расколотый на предмете занимает место",
  "Method 1 (experimental): choose the modifiers you want, BIG MOD 1 and 2 first, then Guide me. A list greys out what can't go with the rest of your goal, and says why. It reads the item as it is, says the next step of the chart, why, and what to do if it fails. Open this step prepares its currency and omens; add the result you got, or copy the item again. The goal stays while the item is open, but isn't part of a saved craft.": "Метод 1 (экспериментально): выберите нужные свойства, сначала BIG MOD 1 и 2, затем нажмите «Вести меня». В списках серым показано то, что не сочетается с остальной целью, и сказано почему. Метод смотрит на предмет в его нынешнем виде и говорит следующий шаг схемы, почему он нужен и что делать при неудаче. «Открыть этот шаг» готовит валюту и предзнаменования; добавьте полученный результат или скопируйте предмет ещё раз. Цель остаётся, пока предмет открыт, но не входит в сохранённый крафт.",
  "No listing matches this item, and changing the filters would find no more.": "Нет объявлений с таким предметом, и изменение фильтров не поможет найти больше.",
  "No {type} listing matches this item, and changing the filters would find no more.": "Нет объявлений типа «{type}» с таким предметом, и изменение фильтров не поможет найти больше.",
  "Another listing type may find sellers: Options → Price check.": "Другой тип объявлений может найти продавцов: «Настройки → Проверка цены».",
  "Advanced Trading can look for other levels, qualities and sockets of this gem.": "Расширенная торговля может искать этот камень с другими уровнями, качеством и гнёздами.",
  "This gem is traded at the game's Currency Exchange, which the trade site doesn't list. The poe.ninja price shown comes from there.": "Этот камень продаётся на игровой бирже (Currency Exchange), которой нет на торговом сайте. Показанная цена poe.ninja взята оттуда.",
  "Lineage Support Gems: their poe.ninja price shows at the top, with its league, whatever the trade site finds. They are traded at the game's Currency Exchange, which the trade site doesn't list. A gem without any price says so.": "Династические камни поддержки: их цена на poe.ninja показана вверху вместе с лигой, что бы ни нашёл торговый сайт. Ими торгуют на игровой бирже (Currency Exchange), которой нет на торговом сайте. Если цены нет вовсе, об этом сказано.",
  "The trade site doesn't recognise your saved login at the moment: searches go without your account. LazyPoe2 keeps it, and tries it again later.": "Торговый сайт сейчас не распознаёт сохранённый вход: поиски идут без вашего аккаунта. LazyPoe2 хранит его и попробует снова позже.",
  "The trade site refused this request, sent with your login. Nothing was changed: you can try again.": "Торговый сайт отклонил этот запрос, отправленный с вашим входом. Ничего не изменено: можно попробовать снова.",
  "The trade site's last answers didn't show your account. Your login is still used. If a search is refused, save a new POESESSID in Options → Price check.": "В последних ответах торгового сайта вашего аккаунта не было видно. Вход по-прежнему используется. Если поиск отклонён, сохраните новый POESESSID в «Настройки → Проверка цены».",
  "If you logged out of pathofexile.com, or the site ended that session, only a new POESESSID will work: save it in Options → Price check.": "Если вы вышли из аккаунта на pathofexile.com или сайт завершил этот сеанс, подойдёт только новый POESESSID: сохраните его в «Настройки → Проверка цены».",
  "GGG says that logging out of its website and back in changes your POESESSID and makes the previous one invalid. It doesn't say how long one lasts.": "GGG сообщает, что выход из аккаунта на её сайте и повторный вход меняют POESESSID, а прежний становится недействительным. Сколько он действует, не сказано.",
  "One player's account from 2021, not a rule of GGG: a login made with Steam ended with the browser, one made by email with “Remember me” lasted about a month.": "Рассказ одного игрока в 2021 году, а не правило GGG: вход через Steam заканчивался вместе с браузером, вход по почте с «Remember me» держался около месяца.",
  "Search again with my saved login": "Искать снова с сохранённым входом",
  "Sends this search again with the login already saved, without pasting it. One search; it counts towards the site's limit.": "Снова отправляет этот поиск с уже сохранённым входом, вставлять его заново не нужно. Один поиск; он учитывается в лимите сайта.",
  "Try this login again": "Попробовать этот вход снова",
  "Your next search will try this login again.": "Следующий поиск снова попробует этот вход.",
  "GGG's post": "Сообщение GGG",
  "The player's post": "Сообщение игрока",
  "One answer without your account never stops your login: LazyPoe2 waits for several signs. When the site really no longer knows it, searches go without your account, the login stays saved, and LazyPoe2 tries it again by itself with one of your later searches, a few times, further and further apart. “Search again with my saved login” tries it at once.": "Один ответ без вашего аккаунта никогда не отключает вход: LazyPoe2 ждёт нескольких признаков. Когда сайт действительно его больше не знает, поиски идут без аккаунта, вход остаётся сохранённым, и LazyPoe2 сам пробует его снова с одним из ваших следующих поисков — несколько раз, всё реже. «Искать снова с сохранённым входом» пробует его сразу.",
  "A tier and a short description for the island rumours, the runes of the Remnants and the Sagas. Change any of them, delete the ones you don't want, add your own. Your changes stay when LazyPoe2 is updated, and are in the backup of your settings.": "Тир и короткое описание для слухов об островах, рун реликтов и саг. Меняйте любые, удаляйте ненужные, добавляйте свои. Ваши изменения сохраняются при обновлении LazyPoe2 и входят в резервную копию настроек.",
  "In the game, open Uncharted Waters and press {key}: the tier, the zone and the description of each rumour show, and the best one stands out. The runes and the Sagas are only listed here: the screen isn't read for them.": "В игре откройте Uncharted Waters и нажмите {key}: появятся тир, зона и описание каждого слуха, а лучший будет выделен. Руны и саги есть только в этом списке: для них экран не считывается.",
  "The tiers come from ConquestCapped's Expedition tier list; the descriptions are in our own words.": "Тиры взяты из списка ConquestCapped по Экспедиции; описания написаны нами.",
  "Open the guide": "Открыть руководство",
  "The zones are the ones of the game's files. For “Somethin' fishy...” and “Bleak and awful...”, the guide has them the other way round: here, each tier follows its zone. Correct them if the game shows you otherwise.": "Зоны взяты из файлов игры. Для «Somethin' fishy...» и «Bleak and awful...» в руководстве они указаны наоборот: здесь каждый тир следует за своей зоной. Исправьте их, если игра показывает иное.",
  "Search a rumour, a rune, a zone…": "Найти слух, руну, зону…",
  "Only the ones I changed": "Только изменённые мной",
  "Click again to lose all your changes": "Нажмите ещё раз, чтобы потерять все изменения",
  "Reset the whole section": "Сбросить весь раздел",
  "The change couldn't be saved.": "Не удалось сохранить изменение.",
  "Tier of {name}": "Тир: {name}",
  "Put back the tier and the texts of the original list": "Вернуть тир и тексты исходного списка",
  "Reset": "Сбросить",
  "Edit": "Изменить",
  "Description": "Описание",
  "The name is what the rumour is recognised by on screen: write it as the game does.": "По названию слух узнаётся на экране: пишите его так же, как в игре.",
  "Nothing to show here.": "Здесь нечего показать.",
  "Deleted:": "Удалённые:",
  "Bring it back": "Вернуть",
  "Island rumours": "Слухи об островах",
  "Best of those recognised": "Лучший из распознанных",
  "Rumour not recognised": "Слух не распознан",
  "Read on screen: “{text}”": "Прочитано на экране: «{text}»",
  "Uncharted Waters is open, but no rumour could be read. Press the shortcut again.": "Окно Uncharted Waters открыто, но ни один слух прочитать не удалось. Нажмите горячую клавишу ещё раз.",
  "Change the tiers and descriptions": "Изменить тиры и описания",
  "On the Atlas' Uncharted Waters: the tier, zone and description of each island rumour, as set in Options → Expedition.": "В окне Uncharted Waters Атласа: тир, зона и описание каждого слуха об островах, как задано в «Настройки → Экспедиция».",
  "Uncharted Waters, on the Atlas: the tier, the zone and a short description of each island rumour, read on screen when you press the key. In Options → Expedition, the rumours, the runes of the Remnants and the Sagas: change every tier and text, delete some, add your own. Experimental: a rumour that isn't certain is said not to be recognised.": "Окно Uncharted Waters в Атласе: тир, зона и короткое описание каждого слуха об островах, прочитанного с экрана по нажатию клавиши. В «Настройки → Экспедиция» — слухи, руны реликтов и саги: меняйте любой тир и текст, удаляйте, добавляйте свои. Экспериментально: слух, в котором нет уверенности, отмечается как нераспознанный.",
  "Open Uncharted Waters on the Atlas and press {key}: each island rumour shows with its tier, its zone and its description, and the best one stands out. Each press reads the screen once and sends nothing to the game. It needs the screen read, in Options → Experimental.": "Откройте Uncharted Waters в Атласе и нажмите {key}: каждый слух об островах появится со своим тиром, зоной и описанием, а лучший будет выделен. Каждое нажатие считывает экран один раз и ничего не отправляет в игру. Нужно чтение экрана в «Настройки → Экспериментально».",
  "Options → Expedition lists the rumours, the runes of the Remnants and the Sagas. Choose a tier in the coloured list, press Edit for the name and the texts, delete an entry or add your own. Reset puts one entry back, “Reset the whole section” all of them.": "В «Настройки → Экспедиция» перечислены слухи, руны реликтов и саги. Выберите тир в цветном списке, нажмите «Изменить», чтобы поменять название и тексты, удалите запись или добавьте свою. «Сбросить» возвращает одну запись, «Сбросить весь раздел» — все.",
  "“Rumour not recognised” means that the line could be two rumours, or none: LazyPoe2 doesn't guess. A rumour you add or rename is recognised by its name: write it as the game does.": "«Слух не распознан» означает, что строка может быть двумя разными слухами или ни одним: LazyPoe2 не гадает. Добавленный или переименованный слух узнаётся по названию: пишите его так же, как в игре.",
  "Seen on one real screenshot, in English. French and Spanish rumours were only tried on made-up pictures. Russian, Korean and Chinese ones aren't read.": "Проверено на одном настоящем снимке экрана, на английском. Французские и испанские слухи проверялись только на искусственных изображениях. Русские, корейские и китайские не считываются.",
  "Remnant runes": "Руны реликтов",
  "Sagas": "Саги",
  "Add a rumour": "Добавить слух",
  "Add a rune": "Добавить руну",
  "Add a Saga": "Добавить сагу",
  "Zone": "Зона",
  "Effect": "Эффект",
  "How close it is to the best roll possible on this base, all tiers together:": "Насколько оно близко к лучшему значению, возможному на этой основе, по всем тирам:",
  "{value} of {best} possible": "{value} из {best} возможных",
  "{value}, the best possible being {best} (lower is better)": "{value} при лучшем возможном {best} (меньше — лучше)",
  "item level {level}: {reachable} at best": "уровень предмета {level}: не лучше {reachable}",
  "Average of the {n} values.": "Среднее по значениям: {n}.",
  "Show how close each modifier is to its best roll": "Показывать, насколько каждое свойство близко к лучшему значению",
  "A small percentage beside the points: the modifier's value compared with the best one possible on this base, all tiers together. +118 to maximum Life on boots that can have 159 shows 74%. Hover it for the detail, and for the best roll this item's level allows. The gear score and the points don't change. Nothing is shown when the best roll isn't known for sure: uniques, implicits, waystones, tablets, or a value changed by something else.": "Небольшой процент рядом с очками: значение свойства по сравнению с лучшим возможным на этой основе, по всем тирам. +118 к максимуму здоровья на обуви, где может быть 159, — это 74%. Наведите курсор, чтобы увидеть подробности и лучшее значение, доступное при уровне этого предмета. Оценка экипировки и очки не меняются. Ничего не показывается, если лучшее значение точно не известно: уникальные предметы, собственные свойства, путевые камни, плитки или значение, изменённое чем-то ещё.",
  "How close to the best roll": "Близость к лучшему значению",
  "Optional, off by default: beside each modifier, a small percentage tells how close its value is to the best one possible on that base, all tiers together. A poor T1 and a perfect T1 no longer look the same. Turn it on in Options → Item check.": "Необязательно, по умолчанию выключено: небольшой процент рядом с каждым свойством показывает, насколько его значение близко к лучшему возможному на этой основе, по всем тирам. Слабый T1 и идеальный T1 больше не выглядят одинаково. Включается в «Настройки → Проверка предмета».",
  "Options → Item check can show a percentage beside each modifier, off by default: its value divided by the best one possible on this base, all tiers together. When the item level is too low for the best tier, the best stays the same and the hover text gives what this level allows. With several values, it is their average. The gear score doesn't use it.": "«Настройки → Проверка предмета» может показывать процент рядом с каждым свойством (по умолчанию выключено): его значение, делённое на лучшее возможное на этой основе, по всем тирам. Если уровень предмета слишком низок для лучшего тира, лучшее значение остаётся тем же, а подсказка показывает, что доступно при этом уровне. Если значений несколько, берётся их среднее. Оценка экипировки его не использует.",
  "1 more line": "ещё 1 строка",
  "Also searched with: {list}. Full shows them.": "В поиске также учтено: {list}. Это видно в полном виде.",
  "Asking prices, not sales: it may sell for less.": "Это запрашиваемые цены, а не продажи: предмет может уйти дешевле.",
  "Asking the trade site for similar items.": "Ищем похожие предметы на торговом сайте.",
  "Cheapest listings": "Самые дешёвые предложения",
  "From {n} sellers: each one counts once in the price.": "Продавцов: {n}. Каждый учтён в цене один раз.",
  "Full": "Полный",
  "Full: every filter and option": "Полный: все фильтры и параметры",
  "Full: every filter and option.": "Полный: все фильтры и параметры.",
  "No listing passes all of these filters together. Untick one, then press Search prices.": "Ни одно предложение не проходит все эти фильтры сразу. Снимите одну отметку и нажмите «Найти цены».",
  "No usable price": "Нет пригодной цены",
  "None of the listings read has a price that can be shown here.": "Ни у одного из прочитанных предложений нет цены, которую можно показать здесь.",
  "Not sorted by price": "Сортировка не по цене",
  "Nothing like it for sale": "Ничего похожего в продаже нет",
  "One search on the trade site's exchange.": "Один поиск в разделе обмена торгового сайта.",
  "Or keep one or two lines ticked below, then press Search prices.": "Или оставьте отмеченными одну-две строки ниже и нажмите «Найти цены».",
  "Price check view": "Вид проверки цены",
  "Searched with": "Искали по строкам",
  "Show the sellers": "Показать продавцов",
  "Simple": "Простой",
  "Simple: the price at a glance.": "Простой: цена с первого взгляда.",
  "Simple: the price, what it is based on and the cheapest listings": "Простой: цена, на чём она основана, и самые дешёвые предложения",
  "Suggested price": "Рекомендуемая цена",
  "The Simple and Full buttons at the top of the price check change it too: your last choice is kept. The settings below apply to both views.": "Вид меняют и кнопки «Простой» и «Полный» вверху окна проверки цены: последний выбор сохраняется. Настройки ниже действуют для обоих видов.",
  "The ticks changed: press Search prices for a new price.": "Отметки изменились: нажмите «Найти цены», чтобы получить новую цену.",
  "The {n} cheapest ask": "Цены {n} самых дешёвых:",
  "The {n} for sale ask": "Цены всех предложений ({n}):",
  "from {min}": "от {min}",
  "listed {age} ago": "выставлено {age} назад",
  "poe.ninja price, updated {age} ago. The game's exchange can differ.": "Цена poe.ninja, обновлена {age} назад. Курс игровой биржи может отличаться.",
  "up to {max}": "до {max}",
  "{low} to {high}": "{low} – {high}",
  "{n} for sale": "в продаже: {n}",
  "{n} left out: the rate of their currency isn't known.": "Не учтено: {n}. Курс их валюты неизвестен.",
  "{n} more lines": "ещё {n} {n|строка|строки|строк}",
  "{n} uniques share this base: Full lists them.": "Уникальных предметов на этой основе: {n}. Их список — в полном виде.",
  "Many similar listings": "Много похожих предложений",
  "Some similar listings": "Есть похожие предложения",
  "Few listings": "Мало предложений",
  "Prices far apart": "Большой разброс цен",
  "Very broad search": "Очень широкий поиск",
  "Too few sellers": "Слишком мало продавцов",
  "With fewer than 5 sellers, a price would be a guess.": "Если продавцов меньше 5, цена была бы догадкой.",
  "Prices too far apart": "Слишком большой разброс цен",
  "No single price stands for these listings: compare them with your item.": "Одной ценой эти предложения не описать: сравните их со своим предметом.",
  "Can't be compared": "Нельзя сравнить",
  "Most of these listings ask for currencies whose rate isn't known.": "В большинстве этих предложений указана валюта, курс которой неизвестен.",
  "{n} listings match the ticked lines, so your item may be worth more. Tick more lines for a more accurate price.": "Отмеченным строкам соответствует предложений: {n}. Возможно, ваш предмет стоит дороже. Отметьте больше строк, чтобы уточнить цену.",
  "Price check: simple view": "Проверка цены: простой вид",
  "A shorter price check: one suggested price, the prices it comes from, a few lines to tick and the four cheapest listings with their gear score. The suggested price is the middle one of what the cheapest sellers ask, not what items sold for. When the listings can't give a fair one, it says why instead. Choose Simple or Full under the item's name: your choice is kept.": "Проверка цены покороче: рекомендуемая цена, цены, из которых она получена, несколько строк с отметками и четыре самых дешёвых предложения с оценкой экипировки. Рекомендуемая цена — средняя по порядку среди того, что просят самые дешёвые продавцы, а не цена реальных продаж. Если по предложениям нельзя назвать честную цену, объясняется почему. Выберите «Простой» или «Полный» под названием предмета: выбор сохраняется.",
  "Simple and Full, under the item's name, change the view at any moment: the search, its prices and your ticks stay, and nothing is sent to the trade site. Your last choice is kept; Options → Price check has it too. A new player starts in Simple; if you used LazyPoe2 before, yours stays Full until you change it.": "Кнопки «Простой» и «Полный» под названием предмета меняют вид в любой момент: поиск, его цены и ваши отметки остаются, а на торговый сайт ничего не отправляется. Последний выбор сохраняется; он есть и в «Настройки → Проверка цены». Новый игрок начинает с простого вида; если вы уже пользовались LazyPoe2, у вас останется полный, пока вы его не смените.",
  "Simple shows a suggested price: the middle one of the 10 cheapest listings, each seller counted once, currencies compared at poe.ninja's rates. These are asking prices, not sales: the item may sell for less, or not at all.": "Простой вид показывает рекомендуемую цену: среднюю по порядку из 10 самых дешёвых предложений, где каждый продавец учтён один раз, а валюты сравниваются по курсам poe.ninja. Это запрашиваемые цены, а не продажи: предмет может уйти дешевле или не продаться вовсе.",
  "There is no suggested price with fewer than 5 sellers, prices too far apart, or currencies whose rate isn't known. The listings stay under it: compare them with yours.": "Рекомендуемой цены нет, если продавцов меньше 5, разброс цен слишком велик или курс валюты неизвестен. Предложения остаются ниже: сравните их со своим предметом.",
  "Very broad search, beside the price of a rare or magic item, means that more than 200 listings match, not that their prices are far apart. The cheapest ones may have little in common with your item, which may be worth more: tick more lines for a more accurate price.": "«Очень широкий поиск» рядом с ценой редкого или магического предмета означает, что подошло больше 200 предложений, а не что у них большой разброс цен. У самых дешёвых может быть мало общего с вашим предметом, и он может стоить дороже: отметьте больше строк, чтобы уточнить цену.",
  "In Simple, a line says which filters count in the search without being shown there. Currency shows poe.ninja's price first, and asks for the trade site's sellers only when you press Show the sellers.": "В простом виде отдельная строка говорит, какие фильтры учтены в поиске, но здесь не показаны. Для валюты сначала показана цена poe.ninja, а продавцы с торгового сайта запрашиваются только по кнопке «Показать продавцов».",
  "The words of this item's language couldn't be loaded. Please try again.": "Не удалось загрузить слова языка этого предмета. Попробуйте ещё раз.",
  "{language} couldn't be loaded.": "Не удалось загрузить язык: {language}.",
  "Try again": "Повторить",
  "First setup": "Первая настройка",
  "Language, main shortcuts and the price check's default view, on one screen. Your settings stay as they are until you change one.": "Язык, основные горячие клавиши и вид проверки цены по умолчанию — на одном экране. Ваши настройки не меняются, пока вы сами их не измените.",
  "Open the setup": "Открыть первую настройку",
  "Once, when LazyPoe2 first opens: your language, the main shortcuts, and which price check opens by default, Simple or Full. Each choice is saved at once and you can skip at any time. Open it again at the top of the options.": "Один раз, когда LazyPoe2 открывается впервые: ваш язык, основные горячие клавиши и вид проверки цены по умолчанию, простой или полный. Каждый выбор сохраняется сразу, пропустить можно в любой момент. Открыть снова можно вверху настроек.",
  "For a new player, four short steps: language, shortcuts, price check, then how to try it. Next and Back move between them.": "Для нового игрока — четыре коротких шага: язык, горячие клавиши, проверка цены и как всё это попробовать. Между ними переходят кнопками «Далее» и «Назад».",
  "If you already used LazyPoe2, one screen shows your settings as they are: Keep these settings closes it without changing anything, Change opens one of them, Go step by step goes through them all.": "Если вы уже пользовались LazyPoe2, один экран показывает ваши настройки как есть: «Оставить эти настройки» закрывает его, ничего не меняя, «Изменить» открывает одну из них, «Пройти по шагам» — все по очереди.",
  "Each choice is saved as you make it. Skip setup, or the window's cross, ends it: it doesn't open by itself again. Open the setup, at the top of the options, brings it back.": "Каждый выбор сохраняется сразу. «Пропустить» или крестик окна завершает настройку: сама она больше не откроется. Вернуть её можно кнопкой «Открыть первую настройку» вверху настроек.",
  "It never opens over the game: if the game runs, it waits until you close it or open LazyPoe2 yourself. When you go back to the game half way, it waits where you were. What's new comes after it.": "Она никогда не открывается поверх игры: если игра запущена, она ждёт, пока вы её закроете или сами откроете LazyPoe2. Если вы вернётесь в игру на полпути, она подождёт на том же месте. «Что нового» показывается после неё.",
  "Try it": "Попробуйте",
  "Welcome to LazyPoe2": "Добро пожаловать в LazyPoe2",
  "Three quick choices, already filled in. You can skip at any time.": "Три быстрых выбора, уже заполненных. Пропустить можно в любой момент.",
  "Language of LazyPoe2": "Язык LazyPoe2",
  "translated by AI": "переведено ИИ",
  "Your game can be in any of these languages: items are read whatever you choose here.": "Игра может быть на любом из этих языков: предметы читаются, что бы вы здесь ни выбрали.",
  "What sellers ask for an item like yours.": "Сколько просят за похожий предмет.",
  "Its modifiers, and how good each one is.": "Его свойства и их качество.",
  "Opens the item's search in your browser.": "Открывает поиск предмета в вашем браузере.",
  "Closes what LazyPoe2 shows over the game.": "Закрывает окна LazyPoe2 поверх игры.",
  "Your shortcuts": "Ваши горячие клавиши",
  "In game, put the mouse on an item, then press one of these. To change one, click its key, then press the new key or mouse button.": "В игре наведите курсор на предмет и нажмите одну из этих клавиш. Чтобы сменить клавишу, щёлкните по ней и нажмите новую клавишу или кнопку мыши.",
  "Another overlay running? Use keys it doesn't use. Every shortcut is in Options → Shortcuts.": "Запущен другой оверлей? Выберите клавиши, которые он не использует. Все сочетания — в «Настройки → Горячие клавиши».",
  "One suggested price and the cheapest listings.": "Одна рекомендуемая цена и самые дешёвые предложения.",
  "Every filter and option, and the listings beside them.": "Все фильтры и параметры, а рядом — предложения.",
  "Price check: which view opens by default?": "Проверка цены: какой вид открывать по умолчанию?",
  "Price check: view opened by default": "Проверка цены: вид по умолчанию",
  "Change it at any time with the Simple and Full buttons at the top of the price check, or in Options → Price check.": "Его можно сменить в любой момент кнопками «Простой» и «Полный» вверху окна проверки цены или в «Настройки → Проверка цены».",
  "Press {price} to see its price, or {mod} to see its modifiers.": "Нажмите {price}, чтобы узнать его цену, или {mod}, чтобы увидеть его свойства.",
  "Press {price} to see its price.": "Нажмите {price}, чтобы узнать его цену.",
  "Press {mod} to see its modifiers.": "Нажмите {mod}, чтобы увидеть его свойства.",
  "Move the mouse away to close the overlay. Hold {keep} to keep it open.": "Отведите курсор, чтобы закрыть оверлей. Удерживайте {keep}, чтобы он остался открытым.",
  "Move the mouse away to close the overlay.": "Отведите курсор, чтобы закрыть оверлей.",
  "Ready. Try it now": "Готово. Попробуйте прямо сейчас",
  "Go back to the game and put the mouse on an item, in your inventory or your stash.": "Вернитесь в игру и наведите курсор на предмет в инвентаре или тайнике.",
  "Where is LazyPoe2?": "Где находится LazyPoe2?",
  "In the tray, near the Windows clock. Click its icon to open this window.": "В области уведомлений, рядом с часами Windows. Щёлкните по значку, чтобы открыть это окно.",
  "Your settings, at a glance": "Ваши настройки одним взглядом",
  "These are your settings now. One click keeps them all.": "Это ваши текущие настройки. Один щелчок — и все они сохранятся как есть.",
  "Go step by step": "Пройти по шагам",
  "Keep these settings": "Оставить эти настройки",
  "Skip setup": "Пропустить",
  "Back to your settings": "К вашим настройкам",
  "Next": "Далее",
  "Finish": "Готово",
  "{value} or more": "{value} или больше",
  "{value} or less": "{value} или меньше",
  "{from} to {to}": "от {from} до {to}",
  "Careful: a waystone with one of these brick or dangerous lines can still light up.": "Осторожно: путевой камень с одной из этих непроходимых или опасных строк всё же может подсветиться.",
  "None of your good rules is in the text: waystones without them light up too.": "Ни одного вашего правила «хорошо» нет в тексте: камни без них тоже подсветятся.",
  "A waystone that is good only by one of these doesn't light up.": "Камень, хороший только по одному из этих правил, не подсветится.",
  "Then, in the game: click the search box of your stash and press {keys}.": "Затем в игре щёлкните по строке поиска тайника и нажмите {keys}.",
  "Stash search": "Поиск в тайнике",
  "From your map check rules": "По вашим правилам проверки карты",
  "No rule yet.": "Правил пока нет.",
  "Mark the waystone modifiers you want or refuse in the map check. Their text for the search box of your stash is then written here.": "Отметьте в проверке карты свойства путевых камней, которые вам нужны или не подходят. Здесь появится их текст для строки поиска тайника.",
  "Your marks are on tablets: this text is for waystones only.": "Ваши отметки — на плитках, а этот текст только для путевых камней.",
  "Set my rules": "Задать правила",
  "at least one of these": "хотя бы одно из этих",
  "…and {n} more": "…и ещё {n}",
  "Every waystone without these lines lights up.": "Подсветится каждый путевой камень без этих строк.",
  "Your game is in {language}: this only works with the game in English for now.": "Язык вашей игры — {language}: пока это работает только с игрой на английском.",
  "LazyPoe2 isn't sure enough of the other languages' texts: a brick could light up.": "LazyPoe2 недостаточно уверен в текстах других языков: может подсветиться непроходимый камень.",
  "Tick at least one of them to get a text.": "Отметьте хотя бы одно, чтобы получить текст.",
  "No waystone can light up: your rules contradict each other.": "Ни один камень не может подсветиться: ваши правила противоречат друг другу.",
  "Your dangerous or brick limits refuse every value you marked good.": "Ваши пределы «опасно» или «непроходимо» исключают все значения, отмеченные как хорошие.",
  "Too many rules for the game: 1 was left out.": "Слишком много правил для игры: 1 не вошло.",
  "Too many rules for the game: {n} were left out.": "Слишком много правил для игры: не вошло {n}.",
  "Not in the text: the game's search couldn't recognise them for certain.": "Не вошли в текст: поиск игры не смог бы распознать их наверняка.",
  "These good values never light up: your own limits refuse them.": "Эти хорошие значения никогда не подсветятся: их исключают ваши же пределы.",
  "“{rule}” also matches lines almost the same, from older patches ({n}).": "«{rule}» совпадает и с почти такими же строками из прежних версий игры ({n}).",
  "“{rule}” also matches: {lines}": "«{rule}» совпадает также с: {lines}",
  "Text for the stash search": "Текст для поиска в тайнике",
  "{n} / {limit} characters": "{n} / {limit} симв.",
  "Copy the text": "Скопировать текст",
  "Change my rules": "Изменить правила",
  "The text couldn't be copied. Please try again.": "Не удалось скопировать текст. Попробуйте ещё раз.",
  "LazyPoe2 never types or clicks in the game.": "LazyPoe2 никогда ничего не вводит и не щёлкает в игре.",
  "For the game in English.": "Для игры на английском.",
  "An unidentified waystone can light up: its modifiers can't be read yet.": "Неопознанный камень может подсветиться: его свойства ещё не видны.",
  "Your marks on tablets aren't used: this text is for waystones only.": "Отметки на плитках не используются: этот текст только для путевых камней.",
  "Never light up": "Не подсвечиваются",
  "Light up": "Подсвечиваются",
  "Good": "Хорошо",
  "From your map check rules, a short text to copy with one button and paste in the search box of your stash: the waystones that suit your build light up. What can't fit is named. For the game in English. The developer tried it in the game, in English, and it seems to work: your feedback is welcome.": "По вашим правилам проверки карты составляется короткий текст: скопируйте его кнопкой и вставьте в строку поиска тайника — подсветятся путевые камни, подходящие вашему билду. То, что не поместилось, названо. Для игры на английском. Разработчик проверил это в игре на английском, и, похоже, всё работает: будем рады отзывам.",
  "Open it from Stash search in the main window, or copy a waystone with {key} and choose its Stash search tab.": "Откройте «Поиск в тайнике» в главном окне или скопируйте путевой камень клавишей {key} и выберите вкладку «Поиск в тайнике».",
  "The text refuses your brick and dangerous lines and, if you marked some, asks for at least one of your good ones. Untick a group to leave it out.": "Текст исключает непроходимые и опасные строки и, если вы отметили хорошие, требует хотя бы одну из них. Снимите отметку с группы, чтобы не учитывать её.",
  "Press Copy the text, click the search box of your stash in the game, then press Ctrl + V. LazyPoe2 never types or clicks in the game.": "Нажмите «Скопировать текст», щёлкните в игре по строке поиска тайника и нажмите Ctrl + V. LazyPoe2 никогда ничего не вводит и не щёлкает в игре.",
  "The game takes 250 characters at most. Brick lines go first, then dangerous, then good: each rule that doesn't fit is named above the text.": "Игра принимает не более 250 символов. Сначала идут непроходимые строки, затем опасные, затем хорошие: каждое непоместившееся правило названо над текстом.",
  "For waystones only, with the game in English for now. An unidentified waystone can light up: its modifiers can't be read yet. The developer tried it in the game, in English, and it seems to work: check a few waystones before you trust it, and tell us what you see.": "Пока только для путевых камней и игры на английском. Неопознанный камень может подсветиться: его свойства ещё не видны. Разработчик проверил это в игре на английском, и, похоже, всё работает: проверьте несколько камней, прежде чем доверять, и расскажите нам, что увидели.",
  "Ritual rewards": "Награды Ритуала",
  "Work in progress, off by default: on the Ritual's Favours window, the screen read key writes the price of the rewards it recognises by their pictures. “?” means that it isn't sure. Those pictures come from GGG's server, only once you press Download: GGG has not approved this, so read the warning first. Turn it on in Options → Experimental. It may not work for you: your feedback is welcome on Discord.": "В разработке, по умолчанию выключено: в окне Favours Ритуала клавиша чтения экрана пишет цену наград, распознанных по изображениям. «?» означает, что уверенности нет. Эти изображения берутся с сервера GGG, только когда вы нажмёте «Загрузить»: GGG этого не одобряла, поэтому сначала прочитайте предупреждение. Включается в «Настройки → Экспериментально». У вас может не работать: будем рады отзывам в Discord.",
  "Turn it on in Options → Experimental → Ritual rewards. Nothing is downloaded before you press Download, under a warning to read first. Then open the Ritual's Favours window and press {key}.": "Включите в «Настройки → Экспериментально → Награды Ритуала». Ничего не загружается, пока вы не нажмёте «Загрузить» под предупреждением, которое стоит прочитать. Затем откройте окно Favours Ритуала и нажмите {key}.",
  "Each reward recognised has its price at its bottom, the best one stands out. “?” means that it isn't sure, and a number that there is something to check: hover that reward in the game and press {mod}. The prices hide while the mouse is on a reward.": "У каждой распознанной награды внизу цена, лучшая выделена. «?» означает, что уверенности нет, а номер — что стоит проверить: наведите курсор на эту награду в игре и нажмите {mod}. Пока мышь на награде, цены скрыты.",
  "This is a grey area. It downloads more than a thousand pictures (about 15 MB, 5 MB kept on this PC) that belong to GGG, which has not approved it. GGG's Terms of Use forbid automated access and copying without its written approval, and a use that breaks its rules can lead to sanctions on accounts. You decide.": "Это серая зона. Загружается более тысячи изображений (около 15 МБ, на этом ПК хранится 5 МБ), принадлежащих GGG, которая этого не одобряла. Условия использования GGG запрещают автоматизированный доступ и копирование без её письменного согласия, а использование с нарушением её правил может привести к санкциям против учётных записей. Решать вам.",
  "These pictures don't come with LazyPoe2: we don't redistribute them ourselves, and the installer stays small. That doesn't make the download approved. Redownload gets the list and every picture again when the game adds items; turning the option off can delete them.": "Эти изображения не входят в LazyPoe2: сами мы их не распространяем, и установщик остаётся небольшим. Одобренной загрузка от этого не становится. «Загрузить заново» снова запрашивает список и все изображения, когда в игре появляются предметы; при выключении функции их можно удалить.",
  "Work in progress: it may not work for you or may not name every item. It needs the game in English, and was only tried in the game on one screen. Your feedback is welcome on Discord.": "В разработке: функция может не работать у вас или называть не все предметы. Игра должна быть на английском; в самой игре функция проверена только на одном экране. Будем рады отзывам в Discord.",
};
