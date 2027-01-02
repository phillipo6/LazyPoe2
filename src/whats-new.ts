// "What's new": shown once in the main window, the first time an updated version starts.
// Add an entry for each release (newest first); a release without one shows nothing.

export interface Text {
  en: string;
  fr: string;
  es?: string;
  ru?: string;
  ko?: string;
  "zh-Hant"?: string;
}

export interface ReleaseNotes {
  /** "0.3.6": betas of that version show it too. */
  version: string;
  /** New features, or only bug fixes. */
  kind: "features" | "fixes";
  title: Text;
  intro?: Text;
  /** `discord`: a button to the Discord server under the list. */
  sections: { heading?: Text; items: Text[]; discord?: boolean }[];
}

/** A title kept in English in every language. */
const sameEverywhere = (text: string): Text => ({ en: text, fr: text, es: text });

export const RELEASE_NOTES: ReleaseNotes[] = [
{
  "version": "0.3.65",
  "kind": "features",
  "title": {
    "en": "New: a search text for your stash, and Ritual rewards as a work in progress",
    "fr": "Nouveau : un texte de recherche pour votre coffre, et les récompenses du Rituel en cours de développement",
    "es": "Novedades: un texto de búsqueda para su alijo y las recompensas del Ritual, en desarrollo",
    "ru": "Новое: текст для поиска в тайнике и награды Ритуала (в разработке)",
    "ko": "새 기능: 보관함 검색용 텍스트와 개발 중인 의식 보상",
    "zh-Hant": "新功能：倉庫搜尋用文字，以及開發中的祭祀獎勵"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: Stash search. It turns your map check rules into a short text: copy it, paste it in the search box of your stash, and the waystones that suit your build light up. For the game in English. The developer tried it in the game, in English, and it seems to work: your feedback is welcome.",
          "fr": "Nouveau : Recherche du coffre. Elle transforme vos règles de vérif. de carte en un texte court : copiez-le, collez-le dans la zone de recherche de votre coffre, et les pierres de passage qui conviennent à votre build s'illuminent. Pour le jeu en anglais. Le développeur l'a essayée en jeu, en anglais, et elle semble marcher : vos retours sont les bienvenus.",
          "es": "Nuevo: Búsqueda en el alijo. Convierte sus reglas de revisión de mapa en un texto corto: cópielo, péguelo en el cuadro de búsqueda de su alijo y se iluminarán las piedras guía que convienen a su build. Para el juego en inglés. El desarrollador la probó en el juego, en inglés, y parece funcionar: sus comentarios son bienvenidos.",
          "ru": "Новое: «Поиск в тайнике». Он превращает ваши правила проверки карты в короткий текст: скопируйте его, вставьте в строку поиска тайника — и подсветятся путевые камни, подходящие вашему билду. Для игры на английском. Разработчик проверил это в игре на английском, и, похоже, всё работает: будем рады отзывам.",
          "ko": "새 기능: 보관함 검색. 지도 확인 규칙을 짧은 텍스트로 바꿔 줍니다. 복사해서 보관함 검색창에 붙여 넣으면 빌드에 맞는 경로석이 강조됩니다. 영어 게임용입니다. 개발자가 영어 게임에서 시험했으며 잘 작동하는 것으로 보입니다. 의견을 보내 주세요.",
          "zh-Hant": "新功能：倉庫搜尋。它會將您的地圖檢查規則轉成一段短文字：複製後貼到倉庫的搜尋欄，適合您流派的換界石便會亮起。適用於英文版遊戲。開發者已在英文版遊戲中試過，看來可以運作：歡迎提供意見。"
        },
        {
          "en": "New, work in progress, off by default: Ritual rewards. On the Ritual's Favours window, the screen read key (Alt + B at first) writes the price of the rewards it recognises. It may not work for you or may not name every item: “?” means that it isn't sure. It needs the game in English, and was only tried in the game on one screen. To turn it on: Options → Experimental → Ritual rewards. Your feedback is welcome on Discord.",
          "fr": "Nouveau, en cours de développement, désactivé par défaut : les récompenses du Rituel. Sur la fenêtre Favours du Rituel, la touche de lecture d'écran (Alt + B au départ) écrit le prix des récompenses qu'elle reconnaît. Cela peut ne pas marcher chez vous ou ne pas nommer tous les objets : « ? » veut dire qu'elle n'est pas sûre. Le jeu doit être en anglais, et l'essai en jeu n'a porté que sur un seul écran. Pour l'activer : Options → Expérimental → Récompenses du Rituel. Vos retours sont les bienvenus sur Discord.",
          "es": "Nuevo, en desarrollo, desactivado por defecto: las recompensas del Ritual. En la ventana Favours del Ritual, la tecla de lectura de pantalla (Alt + B al principio) escribe el precio de las recompensas que reconoce. Puede que no funcione en su caso o que no nombre todos los objetos: «?» significa que no está segura. El juego debe estar en inglés, y solo se probó en el juego en una pantalla. Para activarlo: Opciones → Experimental → Recompensas del Ritual. Sus comentarios son bienvenidos en Discord.",
          "ru": "Новое, в разработке, по умолчанию выключено: награды Ритуала. В окне Favours Ритуала клавиша чтения экрана (сначала Alt + B) пишет цену наград, которые распознала. У вас может не работать или называть не все предметы: «?» означает, что уверенности нет. Игра должна быть на английском; в самой игре функция проверена только на одном экране. Включить: «Настройки → Экспериментально → Награды Ритуала». Будем рады отзывам в Discord.",
          "ko": "새 기능, 개발 중, 기본값은 꺼짐: 의식 보상. 의식의 Favours 창에서 화면 읽기 키(처음에는 Alt + B)를 누르면 인식한 보상의 가격을 표시합니다. 작동하지 않거나 모든 아이템의 이름을 알아내지 못할 수 있으며, ‘?’는 확실하지 않다는 뜻입니다. 게임이 영어여야 하며, 실제 게임에서는 화면 하나에서만 시험했습니다. 켜는 방법: 옵션 → 실험적 → 의식 보상. Discord로 의견을 보내 주세요.",
          "zh-Hant": "新功能，開發中，預設關閉：祭祀獎勵。在祭祀的 Favours 視窗中，畫面讀取鍵（最初為 Alt + B）會寫上它辨識出的獎勵價格。它可能無法在您的電腦上運作，或無法辨識所有物品：「?」表示不確定。遊戲必須是英文版，且只在遊戲中的一個螢幕上試過。開啟方式：選項 → 實驗性 → 祭祀獎勵。歡迎到 Discord 提供意見。"
        },
        {
          "en": "Before you turn Ritual rewards on: it is a grey area. LazyPoe2 then downloads about 1,100 pictures that belong to GGG (about 15 MB, 5 MB kept on your PC), and GGG has not approved this. Its Terms of Use forbid automated access and copying without its written approval, and a use that breaks its rules can lead to sanctions on accounts. Nothing is downloaded before you press Download, under this warning. You decide.",
          "fr": "Avant d'activer les récompenses du Rituel : c'est une zone grise. LazyPoe2 télécharge alors environ 1 100 images qui appartiennent à GGG (environ 15 Mo, 5 Mo gardés sur votre PC), et GGG ne l'a pas approuvé. Ses conditions d'utilisation interdisent les accès automatisés et la copie sans son accord écrit, et un usage contraire à ses règles peut mener à des sanctions sur les comptes. Rien n'est téléchargé avant que vous appuyiez sur Télécharger, sous cet avertissement. C'est à vous de décider.",
          "es": "Antes de activar las recompensas del Ritual: es una zona gris. LazyPoe2 descarga entonces unas 1100 imágenes que pertenecen a GGG (unos 15 MB, 5 MB guardados en su PC), y GGG no lo ha aprobado. Sus condiciones de uso prohíben el acceso automatizado y la copia sin su aprobación por escrito, y un uso contrario a sus normas puede llevar a sanciones en las cuentas. No se descarga nada antes de que pulse Descargar, bajo esta advertencia. Usted decide.",
          "ru": "Прежде чем включить награды Ритуала: это серая зона. LazyPoe2 тогда загружает около 1100 изображений, принадлежащих GGG (около 15 МБ, на вашем ПК хранится 5 МБ), и GGG этого не одобряла. Её условия использования запрещают автоматизированный доступ и копирование без её письменного согласия, а использование с нарушением её правил может привести к санкциям против учётных записей. Ничего не загружается, пока вы не нажмёте «Загрузить» под этим предупреждением. Решать вам.",
          "ko": "의식 보상을 켜기 전에: 이는 회색 지대입니다. 켜면 LazyPoe2가 GGG 소유의 그림 약 1,100개(약 15MB, PC에 5MB 보관)를 다운로드하며, GGG는 이를 승인하지 않았습니다. GGG의 이용 약관은 서면 승인 없는 자동화된 접속과 복제를 금지하며, 규칙에 어긋나는 사용은 계정 제재로 이어질 수 있습니다. 이 경고 아래의 ‘다운로드’를 누르기 전에는 아무것도 다운로드하지 않습니다. 결정은 사용자의 몫입니다.",
          "zh-Hant": "開啟祭祀獎勵之前：這屬於灰色地帶。LazyPoe2 屆時會下載約 1,100 張屬於 GGG 的圖片（約 15 MB，在您的電腦上保留 5 MB），而 GGG 並未核准。其使用條款禁止未經其書面同意的自動化存取與複製，違反其規則的使用可能導致帳號受到處分。在您於此警告下方按「下載」之前，不會下載任何內容。由您決定。"
        },
        {
          "en": "Our place with GGG: we have no approval for it. GGG publishes no procedure to ask for this kind of use, and says that it can't process new applications at the moment. This product isn't affiliated with or endorsed by Grinding Gear Games in any way.",
          "fr": "Notre situation avec GGG : nous n'avons pas son accord pour cela. GGG ne publie pas de procédure pour demander ce genre d'usage, et indique ne pas pouvoir traiter de nouvelles demandes d'applications pour le moment. Ce produit n'est ni affilié à Grinding Gear Games ni approuvé par Grinding Gear Games, de quelque manière que ce soit.",
          "es": "Nuestra situación con GGG: no tenemos su aprobación para esto. GGG no publica ningún procedimiento para pedir este tipo de uso, e indica que por ahora no puede tramitar nuevas solicitudes de aplicaciones. Este producto no está afiliado a Grinding Gear Games ni respaldado por ellos de ninguna manera.",
          "ru": "Наши отношения с GGG: её согласия на это у нас нет. GGG не публикует порядка, по которому можно запросить такое использование, и сообщает, что сейчас не может рассматривать новые заявки приложений. Этот продукт никак не связан с Grinding Gear Games и не одобрен ею.",
          "ko": "GGG와의 관계: 저희는 이에 대한 승인을 받지 않았습니다. GGG는 이런 사용을 요청하는 절차를 공개하지 않으며, 현재 새로운 애플리케이션 신청을 처리할 수 없다고 밝히고 있습니다. 이 제품은 Grinding Gear Games와 어떠한 제휴 관계도 없으며 보증을 받지도 않았습니다.",
          "zh-Hant": "我們與 GGG 的關係：我們沒有取得這方面的核准。GGG 未公布申請此類用途的程序，並表示目前無法處理新的應用程式申請。本產品與 Grinding Gear Games 沒有任何關聯，也未獲其認可。"
        },
        {
          "en": "Why these pictures aren't in the installer: we don't redistribute them ourselves, and the installer stays small for everyone, about 7 MB instead of 12, since the option is optional. That doesn't make the download approved. When the game adds items, Redownload gets the list and the pictures again.",
          "fr": "Pourquoi ces images ne sont pas dans l'installeur : nous ne les redistribuons pas nous-mêmes, et l'installeur reste léger pour tout le monde, environ 7 Mo au lieu de 12, puisque l'option est facultative. Cela ne rend pas le téléchargement approuvé pour autant. Quand le jeu ajoute des objets, Télécharger à nouveau redemande la liste et les images.",
          "es": "Por qué estas imágenes no están en el instalador: no las redistribuimos nosotros, y el instalador sigue siendo ligero para todos, unos 7 MB en lugar de 12, ya que la opción es facultativa. Eso no significa que la descarga esté aprobada. Cuando el juego añade objetos, Descargar de nuevo vuelve a pedir la lista y las imágenes.",
          "ru": "Почему этих изображений нет в установщике: сами мы их не распространяем, и установщик остаётся небольшим для всех — около 7 МБ вместо 12, ведь функция необязательна. Одобренной загрузка от этого не становится. Когда в игре появляются предметы, «Загрузить заново» снова запрашивает список и изображения.",
          "ko": "이 그림이 설치 파일에 없는 이유: 저희가 직접 재배포하지 않으며, 선택 기능이므로 모두를 위해 설치 파일을 12MB가 아닌 약 7MB로 작게 유지합니다. 그렇다고 해서 다운로드가 승인된 것은 아닙니다. 게임에 아이템이 추가되면 ‘다시 다운로드’로 목록과 그림을 다시 받습니다.",
          "zh-Hant": "這些圖片為何不在安裝程式中：我們不自行散布它們，而且此選項並非必要，因此安裝程式對所有人都保持小巧，約 7 MB 而非 12 MB。但這並不代表下載已獲核准。遊戲新增物品時，「重新下載」會再次取得清單與圖片。"
        },
        {
          "en": "Fixed: colours with Alt, in a game smaller than 1440p (1080p, for one). A modifier such as “14(11-14)% increased Rarity of Items found” could stay without its colours, because the “-” of its range is only one pixel high there.",
          "fr": "Corrigé : les couleurs avec Alt, dans un jeu plus petit que 1440p (en 1080p par exemple). Un modificateur comme « 14(11-14)% increased Rarity of Items found » pouvait rester sans couleurs, car le « - » de sa plage n'y fait qu'un pixel de haut.",
          "es": "Corregido: los colores con Alt, en un juego más pequeño que 1440p (1080p, por ejemplo). Un modificador como «14(11-14)% increased Rarity of Items found» podía quedarse sin colores, porque el «-» de su rango solo mide allí un píxel de alto.",
          "ru": "Исправлено: цвета по Alt в игре с разрешением ниже 1440p (например, 1080p). Свойство вроде «14(11-14)% increased Rarity of Items found» могло остаться без цветов, потому что «-» в его диапазоне там высотой всего в один пиксель.",
          "ko": "수정: 1440p보다 작은 게임 화면(예: 1080p)에서 Alt 색상. ‘14(11-14)% increased Rarity of Items found’ 같은 속성이 색 없이 남을 수 있었습니다. 범위의 ‘-’가 그 크기에서는 높이 1픽셀뿐이기 때문입니다.",
          "zh-Hant": "修正：遊戲解析度低於 1440p（例如 1080p）時按住 Alt 的顏色。像「14(11-14)% increased Rarity of Items found」這樣的詞綴可能沒有上色，因為其範圍中的「-」在該解析度下只有一個像素高。"
        },
        {
          "en": "“Error opening file for writing” during an installation? The folder you chose needs administrator rights: run the installer again and keep the folder it proposes. It is in the FAQ of the GitHub page too.",
          "fr": "« Error opening file for writing » pendant une installation ? Le dossier choisi demande les droits d'administrateur : relancez l'installeur et gardez le dossier qu'il propose. C'est aussi dans la FAQ de la page GitHub.",
          "es": "¿«Error opening file for writing» durante una instalación? La carpeta elegida necesita permisos de administrador: vuelva a ejecutar el instalador y conserve la carpeta que propone. También está en las preguntas frecuentes de la página de GitHub.",
          "ru": "«Error opening file for writing» при установке? Выбранная папка требует прав администратора: запустите установщик снова и оставьте предложенную папку. Это есть и в FAQ на странице GitHub.",
          "ko": "설치 중 ‘Error opening file for writing’이 나오나요? 선택한 폴더에 관리자 권한이 필요하기 때문입니다. 설치 파일을 다시 실행하고 제안된 폴더를 그대로 쓰세요. GitHub 페이지의 FAQ에도 있습니다.",
          "zh-Hant": "安裝時出現「Error opening file for writing」？您選擇的資料夾需要系統管理員權限：請重新執行安裝程式，並保留它建議的資料夾。GitHub 頁面的常見問題中也有說明。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.64",
  "kind": "features",
  "title": {
    "en": "New: a simple view of the price check, and a first setup",
    "fr": "Nouveau : une vue simple de la vérification des prix, et un premier réglage",
    "es": "Novedades: una vista simple de la consulta de precio y una configuración inicial",
    "ru": "Новое: простой вид проверки цены и первая настройка",
    "ko": "새 기능: 가격 확인의 간단 보기와 첫 설정",
    "zh-Hant": "新功能：查價的簡易檢視與初次設定"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: a simple view of the price check, with a suggested price, the prices it comes from, a few lines to tick and the four cheapest listings. Choose Simple or Full under the item's name: your choice is kept. If you already used LazyPoe2, yours stays Full until you change it.",
          "fr": "Nouveau : une vue simple de la vérification des prix, avec un prix conseillé, les prix dont il vient, quelques lignes à cocher et les quatre annonces les moins chères. Choisissez Simple ou Complète sous le nom de l'objet : votre choix est gardé. Si vous utilisiez déjà LazyPoe2, la vôtre reste Complète tant que vous ne la changez pas.",
          "es": "Nuevo: una vista simple de la consulta de precio, con un precio sugerido, los precios de los que sale, unas pocas líneas para marcar y los cuatro anuncios más baratos. Elija Simple o Completa bajo el nombre del objeto: su elección se conserva. Si ya usaba LazyPoe2, la suya sigue en Completa hasta que la cambie.",
          "ru": "Новое: простой вид проверки цены — рекомендуемая цена, цены, из которых она получена, несколько строк с отметками и четыре самых дешёвых предложения. Выберите «Простой» или «Полный» под названием предмета: выбор сохраняется. Если вы уже пользовались LazyPoe2, у вас останется полный вид, пока вы его не смените.",
          "ko": "새 기능: 가격 확인의 간단 보기. 추천 가격, 그 근거가 된 가격, 선택할 수 있는 몇 줄, 가장 싼 매물 네 개를 보여 줍니다. 아이템 이름 아래에서 ‘간단’ 또는 ‘전체’를 고르세요. 선택은 유지됩니다. 이미 LazyPoe2를 쓰고 있었다면 직접 바꿀 때까지 ‘전체’로 유지됩니다.",
          "zh-Hant": "新功能：查價的簡易檢視，包含建議價格、其依據的價格、幾行可勾選的項目，以及四筆最便宜的刊登。請在物品名稱下方選擇「簡易」或「完整」：您的選擇會保留。若您先前已使用 LazyPoe2，則會維持「完整」，直到您變更為止。"
        },
        {
          "en": "The suggested price comes from what sellers ask, not from sales: the item may sell for less. When very many listings match, it says so: tick more lines for a more accurate price.",
          "fr": "Le prix conseillé vient de ce que demandent les vendeurs, pas des ventes : l'objet peut se vendre moins cher. Quand énormément d'annonces correspondent, elle le dit : cochez plus de lignes pour un prix plus précis.",
          "es": "El precio sugerido sale de lo que piden los vendedores, no de ventas: el objeto puede venderse por menos. Cuando coinciden muchísimos anuncios, se lo indica: marque más líneas para un precio más preciso.",
          "ru": "Рекомендуемая цена основана на том, что просят продавцы, а не на продажах: предмет может уйти дешевле. Если подходит очень много предложений, об этом сказано: отметьте больше строк, чтобы уточнить цену.",
          "ko": "추천 가격은 실제 판매가가 아니라 판매자들이 부르는 가격에서 나옵니다. 아이템이 더 싸게 팔릴 수 있습니다. 맞는 매물이 아주 많으면 알려 줍니다. 더 정확한 가격을 보려면 줄을 더 선택하세요.",
          "zh-Hant": "建議價格來自賣家的開價，不是成交價：物品可能賣得更低。符合的刊登非常多時會提醒您：勾選更多項目可得到更準確的價格。"
        },
        {
          "en": "New: a short setup opens once for everyone: language, main shortcuts and the view of the price check. If you already have settings, one click on Keep these settings keeps them all. To see it again: Open the setup, at the top of the options.",
          "fr": "Nouveau : un court réglage s'ouvre une fois pour tout le monde : langue, raccourcis principaux et vue de la vérification des prix. Si vous avez déjà vos réglages, un clic sur Garder ces réglages les garde tous. Pour le revoir : Ouvrir le premier réglage, en haut des options.",
          "es": "Nuevo: una breve configuración se abre una vez para todos: idioma, atajos principales y vista de la consulta de precio. Si ya tiene sus ajustes, un clic en Conservar estos ajustes los conserva todos. Para volver a verla: Abrir la configuración inicial, en la parte superior de las opciones.",
          "ru": "Новое: у всех один раз открывается короткая настройка: язык, основные горячие клавиши и вид проверки цены. Если настройки у вас уже есть, один щелчок по кнопке «Оставить эти настройки» сохранит их все. Чтобы увидеть её снова: «Открыть первую настройку» вверху настроек.",
          "ko": "새 기능: 모든 사용자에게 짧은 설정 화면이 한 번 열립니다. 언어, 주요 단축키, 가격 확인 보기를 정합니다. 이미 설정이 있다면 ‘이 설정 유지’를 한 번 클릭하면 모두 그대로 유지됩니다. 다시 보려면 옵션 맨 위의 ‘첫 설정 열기’를 누르세요.",
          "zh-Hant": "新功能：所有人都會看到一次簡短的設定：語言、主要快捷鍵與查價檢視。若您已有設定，按一下「保留這些設定」即可全部保留。若要再次查看：選項頂端的「開啟初次設定」。"
        },
        {
          "en": "Lighter: Russian, Korean and Chinese are loaded only when needed. On our test PC, that alone took LazyPoe2 from 526 to 456 MB of memory. It also uses less of the processor while it waits.",
          "fr": "Plus léger : le russe, le coréen et le chinois ne sont chargés que si besoin. Sur notre PC d'essai, cela seul fait passer LazyPoe2 de 526 à 456 Mo de mémoire. Il utilise aussi moins le processeur quand il attend.",
          "es": "Más ligero: el ruso, el coreano y el chino solo se cargan cuando hacen falta. En nuestro PC de prueba, solo con eso LazyPoe2 pasó de 526 a 456 MB de memoria. También usa menos el procesador mientras espera.",
          "ru": "Легче: русский, корейский и китайский языки загружаются, только когда нужны. На нашем тестовом компьютере одно это снизило расход памяти LazyPoe2 с 526 до 456 МБ. Кроме того, в ожидании программа меньше нагружает процессор.",
          "ko": "더 가벼워짐: 러시아어, 한국어, 중국어는 필요할 때만 불러옵니다. 테스트 PC에서는 이것만으로 LazyPoe2의 메모리 사용량이 526MB에서 456MB로 줄었습니다. 대기 중에는 프로세서도 덜 사용합니다.",
          "zh-Hant": "更輕巧：俄文、韓文與中文只在需要時載入。在我們的測試電腦上，僅此一項就讓 LazyPoe2 的記憶體用量從 526 MB 降到 456 MB。等待時也較少占用處理器。"
        },
        {
          "en": "A new version is now looked for once a day while LazyPoe2 stays open, not only when it starts. Nothing is installed without your click.",
          "fr": "Une nouvelle version est maintenant cherchée une fois par jour tant que LazyPoe2 reste ouvert, et plus seulement au démarrage. Rien ne s'installe sans votre clic.",
          "es": "Ahora se busca una versión nueva una vez al día mientras LazyPoe2 sigue abierto, no solo al iniciarlo. Nada se instala sin su clic.",
          "ru": "Новая версия теперь проверяется раз в день, пока LazyPoe2 открыт, а не только при запуске. Без вашего щелчка ничего не устанавливается.",
          "ko": "이제 LazyPoe2가 열려 있는 동안 시작할 때뿐 아니라 하루에 한 번 새 버전을 확인합니다. 클릭하지 않으면 아무것도 설치되지 않습니다.",
          "zh-Hant": "現在只要 LazyPoe2 保持開啟，就會每天檢查一次新版本，而不只是在啟動時。未經您點擊，不會安裝任何內容。"
        },
        {
          "en": "Fixed: a league that starts while LazyPoe2 is open is noticed within the hour. Wealth can save again when the storage is full. The log and problem recordings no longer show your Windows user name or a seller's name.",
          "fr": "Corrigé : une ligue qui commence pendant que LazyPoe2 est ouvert est vue dans l'heure. Wealth peut de nouveau enregistrer quand le stockage est plein. Le journal et les enregistrements de problème ne montrent plus votre nom d'utilisateur Windows ni le nom d'un vendeur.",
          "es": "Corregido: una liga que empieza con LazyPoe2 abierto se detecta en menos de una hora. Wealth puede volver a guardar cuando el almacenamiento está lleno. El registro y las grabaciones de problemas ya no muestran su nombre de usuario de Windows ni el de un vendedor.",
          "ru": "Исправлено: лига, начавшаяся при открытом LazyPoe2, замечается в течение часа. Wealth снова может сохранять данные, когда хранилище заполнено. В журнале и записях проблем больше нет вашего имени пользователя Windows и имени продавца.",
          "ko": "수정: LazyPoe2가 열려 있는 동안 시작된 리그를 한 시간 안에 알아차립니다. 저장 공간이 가득 차도 Wealth가 다시 저장할 수 있습니다. 로그와 문제 기록에 Windows 사용자 이름이나 판매자 이름이 더 이상 나오지 않습니다.",
          "zh-Hant": "修正：LazyPoe2 開啟期間開始的聯盟，會在一小時內偵測到。儲存空間已滿時，Wealth 可以再次儲存。記錄檔與問題錄製不再顯示您的 Windows 使用者名稱或賣家名稱。"
        },
        {
          "en": "Good to know: the simple view was opened in the game, and a very broad search was fixed after that. That fix, the first setup, the languages loaded when needed and the daily check weren't tried in the game yet. If something looks wrong, please tell us on Discord, with a screenshot if you can.",
          "fr": "À savoir : la vue simple a été ouverte en jeu, et le cas d'une recherche très large a été corrigé ensuite. Cette correction, le premier réglage, les langues chargées si besoin et la vérification quotidienne n'ont pas encore été essayés en jeu. Si quelque chose semble faux, dites-le-nous sur Discord, si possible avec une capture.",
          "es": "Tenga en cuenta: la vista simple se abrió en el juego, y después se corrigió el caso de una búsqueda muy amplia. Esa corrección, la configuración inicial, los idiomas que se cargan cuando hacen falta y la comprobación diaria aún no se probaron en el juego. Si algo parece incorrecto, díganoslo en Discord, si es posible con una captura.",
          "ru": "Важно: простой вид открывали в игре, после чего исправили случай с очень широким поиском. Это исправление, первая настройка, загрузка языков по необходимости и ежедневная проверка в игре ещё не проверены. Если что-то выглядит неверно, напишите нам в Discord, по возможности со снимком.",
          "ko": "알아 두세요: 간단 보기는 게임에서 열어 보았고, 그 뒤 매우 넓은 검색의 경우를 수정했습니다. 이 수정, 첫 설정, 필요할 때 불러오는 언어, 매일 확인은 아직 게임에서 시험하지 않았습니다. 이상한 점이 있으면 Discord에서 알려 주세요. 가능하면 스크린샷도 함께 보내 주세요.",
          "zh-Hant": "請注意：簡易檢視已在遊戲中開啟過，之後修正了搜尋範圍很廣的情況。該修正、初次設定、需要時才載入的語言與每日檢查尚未在遊戲中試過。如有異常，請在 Discord 告訴我們，可以的話請附上截圖。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.63",
  "kind": "features",
  "title": {
    "en": "New: the prices beside the filters, and columns of prices and tiers beside the game's windows",
    "fr": "Nouveau : les prix à côté des filtres, et des colonnes de prix et de tiers à côté des fenêtres du jeu",
    "es": "Novedades: los precios junto a los filtros, y columnas de precios y grados junto a las ventanas del juego",
    "ru": "Новое: цены рядом с фильтрами, а также столбцы цен и тиров рядом с окнами игры",
    "ko": "새 기능: 필터 옆에 표시되는 가격, 게임 창 옆에 표시되는 가격 열과 등급 열",
    "zh-Hant": "新功能：價格顯示在篩選條件旁，遊戲視窗旁新增價格與階層欄位"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: in the price check, the listings now open at the right of the filters instead of under them. At the edge of the screen, the window moves left just enough to show both. Prefer a single column? Options → Overlay.",
          "fr": "Nouveau : dans la vérification des prix, les annonces s'ouvrent maintenant à droite des filtres au lieu d'en dessous. Au bord de l'écran, la fenêtre se décale à gauche juste assez pour montrer les deux. Vous préférez une seule colonne ? Options → Overlay.",
          "es": "Nuevo: en la consulta de precio, los anuncios se abren ahora a la derecha de los filtros, y no debajo. En el borde de la pantalla, la ventana se mueve a la izquierda lo justo para mostrar ambos. ¿Prefiere una sola columna? Opciones → Overlay.",
          "ru": "Новое: при проверке цены предложения теперь открываются справа от фильтров, а не под ними. У края экрана окно сдвигается влево ровно настолько, чтобы было видно и то и другое. Удобнее один столбец? «Настройки → Оверлей».",
          "ko": "새 기능: 가격 확인에서 매물이 이제 필터 아래가 아니라 오른쪽에 열립니다. 화면 가장자리에서는 둘 다 보일 만큼만 창이 왼쪽으로 이동합니다. 한 열이 더 좋다면 옵션 → 오버레이에서 바꾸세요.",
          "zh-Hant": "新功能：查價時，刊登結果現在會在篩選條件的右側開啟，而不是下方。在螢幕邊緣時，視窗會向左移動到剛好能同時顯示兩者。偏好單欄？請至「選項 → 疊加視窗」。"
        },
        {
          "en": "New: on the Runeshape window, Alt + B shows the prices in a column beside it, no longer over it. The best one stands out. A gem poe.ninja has no price for has a See the price button: one click searches the trade site once and shows what sellers ask.",
          "fr": "Nouveau : sur la fenêtre Runeshape, Alt + B affiche les prix dans une colonne à côté, et plus par-dessus. Le meilleur ressort. Une gemme sans prix sur poe.ninja a un bouton Voir le prix : un clic fait une seule recherche sur le site d'échange et montre ce que demandent les vendeurs.",
          "es": "Nuevo: en la ventana Runeshape, Alt + B muestra los precios en una columna al lado, ya no encima. El mejor se destaca. Una gema sin precio en poe.ninja tiene un botón Ver el precio: un clic hace una sola búsqueda en el sitio de intercambio y muestra lo que piden los vendedores.",
          "ru": "Новое: в окне рунотворческих узоров Alt + B показывает цены в столбце рядом с ним, а не поверх него. Лучшая цена выделена. У камня без цены на poe.ninja есть кнопка «Узнать цену»: один щелчок — один поиск на сайте обмена, и видно, сколько просят продавцы.",
          "ko": "새 기능: Runeshape 창에서 Alt + B를 누르면 가격이 창 위가 아니라 옆의 열에 표시됩니다. 가장 좋은 가격은 강조됩니다. poe.ninja에 가격이 없는 젬에는 ‘가격 보기’ 버튼이 있습니다. 한 번 클릭하면 거래 사이트를 한 번 검색해 판매자들이 부르는 가격을 보여 줍니다.",
          "zh-Hant": "新功能：在符文塑形視窗按下 Alt + B，價格會顯示在視窗旁的欄位，不再蓋住視窗，最佳價格會特別標示。poe.ninja 沒有價格的寶石會有「查看價格」按鈕：點一下只在交易網站搜尋一次，並顯示賣家的開價。"
        },
        {
          "en": "New: at the Well of Souls, Alt + B shows the tier and the roll of each option in a column beside the window, level with it.",
          "fr": "Nouveau : au Puits des âmes, Alt + B affiche le tier et le jet de chaque choix dans une colonne à côté de la fenêtre, à sa hauteur.",
          "es": "Nuevo: en el Pozo de las almas, Alt + B muestra el grado y la tirada de cada opción en una columna junto a la ventana, a su misma altura.",
          "ru": "Новое: у Колодца душ Alt + B показывает тир и ролл каждого варианта в столбце рядом с окном, на уровне этого варианта.",
          "ko": "새 기능: 영혼의 우물에서 Alt + B를 누르면 각 선택지의 등급과 수치 위치가 창 옆의 열에, 그 선택지와 같은 높이로 표시됩니다.",
          "zh-Hant": "新功能：在靈魂之井按下 Alt + B，每個選項的階層與數值落點會顯示在視窗旁的欄位，並與該選項對齊。"
        },
        {
          "en": "New, off by default: in the map check, click a waystone's stat (revives, item rarity, pack size…) to choose when it is good, best, dangerous or brick for your build. Hover it to see the lowest and the highest it can be. These stats and the two columns come from ideas and first code by Crystilac.",
          "fr": "Nouveau, désactivé par défaut : dans la vérif. de carte, cliquez sur une stat d'une pierre de téléportation (résurrections, rareté des objets, taille des groupes…) pour choisir quand elle est bonne, excellente, dangereuse ou brick pour votre build. Survolez-la pour voir son minimum et son maximum possibles. Ces stats et les deux colonnes viennent d'idées et d'un premier code de Crystilac.",
          "es": "Nuevo, desactivado por defecto: en la revisión de mapa, haga clic en una estadística de una piedra guía (resurrecciones, rareza de objetos, tamaño de grupo…) para elegir cuándo es buena, excelente, peligrosa o injugable para su build. Pase el ratón por encima para ver su mínimo y su máximo posibles. Estas estadísticas y las dos columnas parten de ideas y de un primer código de Crystilac.",
          "ru": "Новое, по умолчанию выключено: в проверке карты щёлкните по показателю путевого камня (возрождения, редкость предметов, размер групп…) и выберите, когда он для вашего билда хороший, отличный, опасный или непроходимый. Наведите курсор, чтобы увидеть его возможные минимум и максимум. Идеи и первый код этих показателей и двух столбцов — Crystilac.",
          "ko": "새 기능(기본값은 꺼짐): 지도 확인에서 경로석의 수치(부활 횟수, 아이템 희귀도, 무리 규모 등)를 클릭해 내 빌드에 언제 좋음, 최고, 위험, 불가인지 정하세요. 마우스를 올리면 가능한 최소와 최대가 보입니다. 이 수치 기능과 두 열은 Crystilac의 아이디어와 첫 코드를 바탕으로 했습니다.",
          "zh-Hant": "新功能，預設關閉：在地圖檢查中，點擊換界石的屬性（復活次數、物品稀有度、怪群大小等），設定它對您的流派何時算良好、最佳、危險或無法進行。將滑鼠移上去可查看可能的最低值與最高值。這些屬性與兩個欄位來自 Crystilac 的構想與最初的程式碼。"
        },
        {
          "en": "New theme, now the default: Stained slate, coloured glass on dark stone. If you were on Stained glass, it changes once. To go back: Options → Language and window → Theme → Stained glass. The other themes and your colours don't change.",
          "fr": "Nouveau thème, maintenant par défaut : Vitrail et ardoise, du verre coloré sur de la pierre sombre. Si vous étiez sur Vitrail, il change une seule fois. Pour y revenir : Options → Langue et fenêtre → Thème → Vitrail. Les autres thèmes et vos couleurs ne changent pas.",
          "es": "Nuevo tema, ahora el predeterminado: Vidriera y pizarra, cristal de colores sobre piedra oscura. Si usaba Vidriera, cambia una sola vez. Para volver: Opciones → Idioma y ventana → Tema → Vidriera. Los demás temas y sus colores no cambian.",
          "ru": "Новая тема, теперь по умолчанию: «Витраж и сланец», цветное стекло на тёмном камне. Если у вас был «Витраж», тема сменится один раз. Чтобы вернуть: «Настройки → Язык и окно → Тема → Витраж». Другие темы и ваши цвета не меняются.",
          "ko": "새 테마(이제 기본값): 스테인드글라스와 슬레이트. 어두운 돌 위의 색유리입니다. 스테인드글라스를 쓰고 있었다면 한 번만 바뀝니다. 되돌리려면 옵션 → 언어 및 창 → 테마 → 스테인드글라스. 다른 테마와 직접 고른 색은 바뀌지 않습니다.",
          "zh-Hant": "新主題，現為預設：彩繪玻璃與石板，深色石材上的彩色玻璃。若您原本使用「彩繪玻璃」，只會變更一次。若要改回：選項 → 語言與視窗 → 主題 → 彩繪玻璃。其他主題與您選擇的顏色不變。"
        },
        {
          "en": "Fixed: a pinned window is no longer replaced by the next check, and the new one opens beside it when there is room.",
          "fr": "Corrigé : une fenêtre épinglée n'est plus remplacée par la vérification suivante, et la nouvelle s'ouvre à côté quand il y a la place.",
          "es": "Corregido: una ventana fijada ya no se reemplaza con la siguiente consulta, y la nueva se abre a su lado cuando hay sitio.",
          "ru": "Исправлено: закреплённое окно больше не заменяется при следующей проверке, а новое открывается рядом, если хватает места.",
          "ko": "수정: 고정한 창이 다음 확인 때 바뀌지 않으며, 자리가 있으면 새 창이 그 옆에 열립니다.",
          "zh-Hant": "修正：已釘選的視窗不會再被下一次檢查取代；空間足夠時，新視窗會在旁邊開啟。"
        },
        {
          "en": "Fixed: with Alt held, some items stayed without colours depending on where their tooltip opened. And when an item can't be copied, the message now says what to do, for example when the game runs as administrator.",
          "fr": "Corrigé : avec Alt enfoncé, certains objets restaient sans couleurs selon l'endroit où leur fiche s'ouvrait. Et quand un objet ne peut pas être copié, le message dit maintenant quoi faire, par exemple quand le jeu tourne en administrateur.",
          "es": "Corregido: con Alt pulsado, algunos objetos se quedaban sin colores según dónde se abría su descripción. Y cuando un objeto no se puede copiar, el mensaje dice ahora qué hacer, por ejemplo si el juego se ejecuta como administrador.",
          "ru": "Исправлено: при зажатом Alt некоторые предметы оставались без цветов в зависимости от того, где открывалось их описание. А если предмет не удаётся скопировать, сообщение теперь подсказывает, что делать, например когда игра запущена от имени администратора.",
          "ko": "수정: Alt를 누르고 있어도 툴팁이 열리는 위치에 따라 일부 아이템에 색이 입혀지지 않던 문제. 또한 아이템을 복사할 수 없을 때, 예를 들어 게임이 관리자 권한으로 실행 중일 때 무엇을 해야 하는지 메시지로 알려 줍니다.",
          "zh-Hant": "修正：按住 Alt 時，部分物品會因說明視窗開啟的位置而沒有上色。此外，無法複製物品時，訊息現在會說明該怎麼做，例如遊戲以系統管理員身分執行時。"
        },
        {
          "en": "Good to know: the prices beside the filters, the pinned window and the Runeshape column of prices were tried in the game. The rest wasn't yet: the Well of Souls column, the See the price button, the waystone stats and the last two fixes. The Runeshape column was checked on real pictures at 1440p and 4K, the Well of Souls one at 1440p only; other sizes, on resized pictures. If something looks wrong, please tell us on Discord, with a screenshot if you can.",
          "fr": "À savoir : les prix à côté des filtres, la fenêtre épinglée et la colonne des prix de Runeshape ont été essayés en jeu. Pas encore le reste : la colonne du Puits des âmes, le bouton Voir le prix, les stats des pierres de téléportation et les deux dernières corrections. La colonne Runeshape a été vérifiée sur de vraies images en 1440p et en 4K, celle du Puits des âmes en 1440p seulement ; les autres tailles, sur des images redimensionnées. Si quelque chose semble faux, dites-le-nous sur Discord, si possible avec une capture.",
          "es": "Tenga en cuenta: los precios junto a los filtros, la ventana fijada y la columna de precios de Runeshape se probaron en el juego. El resto todavía no: la columna del Pozo de las almas, el botón Ver el precio, las estadísticas de las piedras guía y las dos últimas correcciones. La columna de Runeshape se comprobó con imágenes reales en 1440p y 4K, la del Pozo de las almas solo en 1440p; los demás tamaños, con imágenes redimensionadas. Si algo parece incorrecto, díganoslo en Discord, si es posible con una captura.",
          "ru": "Важно: цены рядом с фильтрами, закреплённое окно и столбец цен рунотворческих узоров проверены в игре. Остальное пока нет: столбец у Колодца душ, кнопка «Узнать цену», показатели путевых камней и два последних исправления. Столбец рунотворческих узоров проверен на настоящих снимках в 1440p и 4K, столбец Колодца душ — только в 1440p; другие размеры — на уменьшенных или увеличенных снимках. Если что-то выглядит неверно, напишите нам в Discord, по возможности со снимком.",
          "ko": "알아 두세요: 필터 옆의 가격, 고정한 창, Runeshape 가격 열은 게임에서 시험했습니다. 나머지는 아직입니다: 영혼의 우물 열, ‘가격 보기’ 버튼, 경로석 수치, 마지막 두 수정 사항. Runeshape 열은 1440p와 4K의 실제 화면으로, 영혼의 우물 열은 1440p로만 확인했으며, 다른 크기는 크기를 바꾼 이미지로 확인했습니다. 이상한 점이 있으면 Discord에서 알려 주세요. 가능하면 스크린샷도 함께 보내 주세요.",
          "zh-Hant": "請注意：篩選條件旁的價格、釘選視窗與符文塑形的價格欄位已在遊戲中試過。其餘尚未試過：靈魂之井欄位、「查看價格」按鈕、換界石屬性與最後兩項修正。符文塑形欄位以 1440p 與 4K 的真實畫面檢查過，靈魂之井欄位僅以 1440p 檢查；其他尺寸則使用縮放後的圖片。如有異常，請在 Discord 告訴我們，可以的話請附上截圖。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.62",
  "kind": "features",
  "title": {
    "en": "New: Expedition rumours with their tier, and how close each modifier is to its best roll",
    "fr": "Nouveau : les rumeurs d'Expédition avec leur tier, et où en est chaque modificateur par rapport à son maximum",
    "es": "Novedades: los rumores de Expedición con su grado, y qué tan cerca está cada modificador de su mejor tirada",
    "ru": "Новое: слухи Экспедиции с тирами и близость каждого свойства к лучшему значению",
    "ko": "새 기능: 등급이 표시되는 탐험 소문, 각 속성이 최고 수치에 얼마나 가까운지 표시",
    "zh-Hant": "新功能：顯示探險傳聞的階層，以及每個詞綴與最佳數值的接近程度"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: on the Atlas, open Uncharted Waters and press Alt + B. Each island rumour shows with its tier, its zone and a short description, and the best one stands out. A rumour that isn't certain is said not to be recognised.",
          "fr": "Nouveau : sur l'Atlas, ouvrez les Eaux inexplorées et appuyez sur Alt + B. Chaque rumeur des îles s'affiche avec son tier, sa zone et une courte description, et la meilleure ressort. Une rumeur qui n'est pas certaine est indiquée comme non reconnue.",
          "es": "Nuevo: en el Atlas, abra Mares inexplorados y pulse Alt + B. Cada rumor de las islas aparece con su grado, su zona y una descripción breve, y el mejor se destaca. Un rumor que no es seguro se indica como no reconocido.",
          "ru": "Новое: откройте Uncharted Waters в Атласе и нажмите Alt + B. У каждого слуха об островах появятся тир, зона и короткое описание, а лучший будет выделен. Слух, в котором нет уверенности, помечается как нераспознанный.",
          "ko": "새 기능: 아틀라스에서 Uncharted Waters를 열고 Alt + B를 누르세요. 각 섬의 소문에 등급, 지역, 짧은 설명이 표시되고 가장 좋은 소문이 강조됩니다. 확실하지 않은 소문은 인식되지 않았다고 표시합니다.",
          "zh-Hant": "新功能：在輿圖上開啟 Uncharted Waters 並按下 Alt + B。每則島嶼傳聞會顯示階層、區域與簡短說明，最佳的一則會特別標示。無法確定的傳聞會標示為無法辨識。"
        },
        {
          "en": "New: Options → Expedition lists the 20 rumours, 33 runes of the Remnants and 4 Sagas. Change any tier or text, delete entries, add your own, and reset when you want. The descriptions are in English. The runes and the Sagas are only listed there, not read on screen.",
          "fr": "Nouveau : Options → Expédition liste les 20 rumeurs, 33 runes des Vestiges et 4 Sagas. Changez un tier ou un texte, supprimez des entrées, ajoutez les vôtres, et réinitialisez quand vous voulez. Les descriptions sont en anglais. Les runes et les Sagas y sont seulement listées, pas lues à l'écran.",
          "es": "Nuevo: Opciones → Expedición enumera los 20 rumores, 33 runas de los vestigios y 4 sagas. Cambie un grado o un texto, elimine entradas, añada las suyas y restablezca cuando quiera. Las descripciones están en inglés. Las runas y las sagas solo se enumeran ahí, no se leen en pantalla.",
          "ru": "Новое: в «Настройки → Экспедиция» перечислены 20 слухов, 33 руны и 4 саги. Меняйте тиры и тексты, удаляйте записи, добавляйте свои и сбрасывайте, когда захотите. Описания на английском. Руны и саги там только перечислены, с экрана они не читаются.",
          "ko": "새 기능: 옵션 → 탐험에 소문 20개, 유적의 룬 33개, 영웅담 4개가 있습니다. 등급과 텍스트를 바꾸고, 항목을 삭제하거나 직접 추가하고, 원할 때 초기화할 수 있습니다. 설명은 영어입니다. 룬과 영웅담은 목록에만 있으며 화면에서 읽지 않습니다.",
          "zh-Hant": "新功能：選項 → 探險列出 20 則傳聞、33 個遺物符文與 4 個傳奇。您可以變更階層或文字、刪除項目、新增自己的項目，並隨時重設。說明為英文。符文與傳奇僅列於清單中，不會從畫面讀取。"
        },
        {
          "en": "New, off by default: a small percentage beside each modifier tells how close its value is to the best one possible on that base, all tiers together. Turn it on in Options → Item check. The gear score doesn't change.",
          "fr": "Nouveau, désactivé par défaut : un petit pourcentage à côté de chaque modificateur dit où en est sa valeur par rapport à la meilleure possible sur cette base, tous tiers confondus. Activez-le dans Options → Vérif. des objets. Le score d'équipement ne change pas.",
          "es": "Nuevo, desactivado por defecto: un pequeño porcentaje junto a cada modificador indica qué tan cerca está su valor del mejor posible en esa base, con todos los grados. Actívelo en Opciones → Revisión de objetos. La puntuación del equipo no cambia.",
          "ru": "Новое, по умолчанию выключено: небольшой процент рядом с каждым свойством показывает, насколько его значение близко к лучшему возможному на этой основе по всем тирам. Включается в «Настройки → Проверка предметов». Оценка снаряжения не меняется.",
          "ko": "새 기능(기본값은 꺼짐): 각 속성 옆의 작은 백분율이 모든 등급을 통틀어 그 베이스에서 가능한 최고 수치에 얼마나 가까운지 알려 줍니다. 옵션 → 아이템 확인에서 켜세요. 장비 점수는 바뀌지 않습니다.",
          "zh-Hant": "新功能，預設關閉：每個詞綴旁的小百分比，說明其數值與該基底在所有階層中可能的最佳數值有多接近。請在選項 → 物品檢查中開啟。裝備評分不變。"
        },
        {
          "en": "Fixed: with Alt held, a magic item with a long name, such as Ranger's Engraved Bracers of the Polar Bear, stayed without colours. Its name is now read whole.",
          "fr": "Corrigé : avec Alt enfoncé, un objet magique au nom long, comme Ranger's Engraved Bracers of the Polar Bear, restait sans couleurs. Son nom est maintenant lu en entier.",
          "es": "Corregido: con Alt pulsado, un objeto mágico de nombre largo, como Ranger's Engraved Bracers of the Polar Bear, se quedaba sin colores. Ahora su nombre se lee entero.",
          "ru": "Исправлено: при зажатом Alt волшебный предмет с длинным названием, например Ranger's Engraved Bracers of the Polar Bear, оставался без цветов. Теперь его название читается целиком.",
          "ko": "수정: Alt를 누르고 있어도 Ranger's Engraved Bracers of the Polar Bear처럼 이름이 긴 마법 아이템에 색이 입혀지지 않던 문제. 이제 이름 전체를 읽습니다.",
          "zh-Hant": "修正：按住 Alt 時，名稱較長的魔法物品（例如 Ranger's Engraved Bracers of the Polar Bear）沒有上色。現在會讀取完整名稱。"
        },
        {
          "en": "Good to know: none of this was tried in the game itself yet. Rumours are read in a game in English, French or Spanish only, and only English was checked on a real screenshot. If something looks wrong, please tell us on Discord, with a screenshot if you can.",
          "fr": "À savoir : rien de tout cela n'a encore été essayé en jeu. Les rumeurs sont lues seulement dans un jeu en anglais, en français ou en espagnol, et seul l'anglais a été vérifié sur une vraie capture. Si quelque chose semble faux, dites-le-nous sur Discord, si possible avec une capture.",
          "es": "Tenga en cuenta: nada de esto se ha probado todavía en el juego. Los rumores solo se leen con el juego en inglés, francés o español, y solo el inglés se comprobó con una captura real. Si algo parece incorrecto, díganoslo en Discord, si es posible con una captura.",
          "ru": "Важно: всё это ещё не проверено в самой игре. Слухи читаются, только если игра на английском, французском или испанском, и лишь английский проверен на настоящем снимке экрана. Если что-то выглядит неверно, напишите нам в Discord, по возможности со снимком.",
          "ko": "알아 두세요: 아직 어느 것도 게임에서 직접 시험하지 않았습니다. 소문은 영어, 프랑스어, 스페인어 게임에서만 읽으며, 실제 스크린샷으로 확인한 것은 영어뿐입니다. 이상한 점이 있으면 Discord에서 알려 주세요. 가능하면 스크린샷도 함께 보내 주세요.",
          "zh-Hant": "請注意：以上內容都尚未在遊戲中實際試過。傳聞僅能在英文、法文或西班牙文的遊戲中讀取，且只有英文以真實截圖檢查過。如有異常，請在 Discord 告訴我們，可以的話請附上截圖。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.61",
  "kind": "fixes",
  "title": {
    "en": "Fixes: colours with Alt on more lines of your items, and Alt + B on the “Skill Level 20” rewards",
    "fr": "Corrections : couleurs avec Alt sur plus de lignes de vos objets, et Alt + B sur les récompenses « Skill Level 20 »",
    "es": "Correcciones: colores con Alt en más líneas de sus objetos, y Alt + B en las recompensas «Skill Level 20»",
    "ru": "Исправления: цвета по Alt на большем числе строк предметов и Alt + B на наградах «Skill Level 20»",
    "ko": "수정: 더 많은 아이템 줄에 Alt 색상 적용, “Skill Level 20” 보상의 Alt + B",
    "zh-Hant": "修正：Alt 可為物品上更多行上色，以及「Skill Level 20」獎勵的 Alt + B"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Fixed: with Alt held, some lines you had marked stayed without colour because their number wasn't read, for example +41(41-45)% to Fire Resistance. LazyPoe2 now recovers more of these numbers.",
          "fr": "Corrigé : avec Alt enfoncé, certaines lignes que vous aviez marquées restaient sans couleur parce que leur nombre n'était pas lu, par exemple +41(41-45)% to Fire Resistance. LazyPoe2 retrouve maintenant davantage de ces nombres.",
          "es": "Corregido: con Alt pulsado, algunas líneas que había marcado se quedaban sin color porque no se leía su número, por ejemplo +41(41-45)% to Fire Resistance. Ahora LazyPoe2 recupera más de esos números.",
          "ru": "Исправлено: при зажатом Alt некоторые отмеченные вами строки оставались без цвета, потому что их число не читалось, например +41(41-45)% to Fire Resistance. Теперь LazyPoe2 распознаёт больше таких чисел.",
          "ko": "수정: Alt를 누르고 있어도 숫자를 읽지 못해 표시한 줄에 색이 입혀지지 않던 문제(예: +41(41-45)% to Fire Resistance). 이제 이런 숫자를 더 많이 찾아냅니다.",
          "zh-Hant": "修正：按住 Alt 時，您標記過的某些行因數字未被讀取而沒有上色，例如 +41(41-45)% to Fire Resistance。現在 LazyPoe2 能讀到更多這類數字。"
        },
        {
          "en": "Fixed: a modifier written on three lines, such as Evasion Rating, Energy Shield, then their %, now takes its colour too.",
          "fr": "Corrigé : un modificateur écrit sur trois lignes, comme Evasion Rating, Energy Shield, puis leur %, prend maintenant aussi sa couleur.",
          "es": "Corregido: un modificador escrito en tres líneas, como Evasion Rating, Energy Shield y después su %, ahora también toma su color.",
          "ru": "Исправлено: модификатор из трёх строк, например Evasion Rating, Energy Shield и затем их %, теперь тоже получает свой цвет.",
          "ko": "수정: Evasion Rating, Energy Shield, 그다음 두 수치의 %처럼 세 줄로 적힌 속성에도 이제 색이 입혀집니다.",
          "zh-Hant": "修正：寫成三行的詞綴（例如 Evasion Rating、Energy Shield，接著是兩者的 %）現在也會上色。"
        },
        {
          "en": "Better: lines the game marks “CoW” instead of a tier, such as fractured modifiers, take your colour when their tier is certain. The “CoW” label itself doesn't change.",
          "fr": "Mieux : les lignes que le jeu marque « CoW » à la place d'un tier, comme les modificateurs fracturés, prennent votre couleur quand leur tier est certain. L'étiquette « CoW » elle-même ne change pas.",
          "es": "Mejor: las líneas que el juego marca con «CoW» en lugar de un grado, como los modificadores fracturados, toman su color cuando el grado es seguro. La etiqueta «CoW» no cambia.",
          "ru": "Лучше: строки, которые игра помечает «CoW» вместо тира, например расколотые модификаторы, получают ваш цвет, если их тир известен точно. Сама метка «CoW» не меняется.",
          "ko": "개선: 분열된 속성처럼 게임이 등급 대신 “CoW”로 표시하는 줄도 등급이 확실하면 색이 입혀집니다. “CoW” 표시 자체는 바뀌지 않습니다.",
          "zh-Hant": "改進：遊戲以「CoW」取代階層標示的行（例如破裂詞綴），在階層確定時也會套用您的顏色。「CoW」標籤本身不變。"
        },
        {
          "en": "Fixed: in the Runeshape Combinations window, Alt + B left the “Skill Level 20: …” rewards without a label. They now show their price when poe.ninja has one for that gem at that level, otherwise “no economy quote”.",
          "fr": "Corrigé : dans la fenêtre des combinaisons Runeshape, Alt + B laissait les récompenses « Skill Level 20: … » sans étiquette. Elles montrent maintenant leur prix quand poe.ninja en a un pour cette gemme à ce niveau, sinon « pas de cotation ».",
          "es": "Corregido: en la ventana de combinaciones Runeshape, Alt + B dejaba sin etiqueta las recompensas «Skill Level 20: …». Ahora muestran su precio cuando poe.ninja tiene uno para esa gema a ese nivel; si no, «sin cotización».",
          "ru": "Исправлено: в окне сочетаний Runeshape Alt + B оставлял награды «Skill Level 20: …» без подписи. Теперь у них видна цена, если на poe.ninja она есть для этого камня этого уровня, иначе «нет котировки».",
          "ko": "수정: Runeshape 조합 창에서 Alt + B를 눌러도 “Skill Level 20: …” 보상에 표시가 없던 문제. 이제 poe.ninja에 해당 레벨의 해당 젬 가격이 있으면 가격을, 없으면 “시세 없음”을 표시합니다.",
          "zh-Hant": "修正：在 Runeshape 組合視窗中，Alt + B 不會為「Skill Level 20: …」獎勵加上標籤。現在若 poe.ninja 有該寶石該等級的價格就會顯示，否則顯示「無報價」。"
        },
        {
          "en": "Good to know: these fixes were checked on saved pictures, not in the game itself yet. A line LazyPoe2 isn't sure about stays without colour. If something looks wrong, please tell us on Discord, with a screenshot if you can.",
          "fr": "À savoir : ces corrections ont été vérifiées sur des images enregistrées, pas encore en jeu. Une ligne dont LazyPoe2 n'est pas sûr reste sans couleur. Si quelque chose semble faux, dites-le-nous sur Discord, si possible avec une capture.",
          "es": "Tenga en cuenta: estas correcciones se comprobaron con imágenes guardadas, todavía no en el juego. Una línea de la que LazyPoe2 no está seguro se queda sin color. Si algo parece incorrecto, díganoslo en Discord, si es posible con una captura.",
          "ru": "Важно: эти исправления проверены на сохранённых изображениях, но ещё не в самой игре. Строка, в которой LazyPoe2 не уверен, остаётся без цвета. Если что-то выглядит неверно, напишите нам в Discord, по возможности со снимком.",
          "ko": "알아 두세요: 이 수정 사항은 저장된 이미지로 확인했으며 아직 게임에서 직접 시험하지 않았습니다. LazyPoe2가 확신하지 못하는 줄은 색 없이 남습니다. 이상한 점이 있으면 Discord에서 알려 주세요. 가능하면 스크린샷도 함께 보내 주세요.",
          "zh-Hant": "請注意：這些修正已用儲存的圖片檢查過，但尚未在遊戲中實際試過。LazyPoe2 無法確定的行不會上色。如有異常，請在 Discord 告訴我們，可以的話請附上截圖。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.60",
  "kind": "features",
  "title": {
    "en": "Price check: one slider for every minimum value. Alt colours: waystones, tablets and more game languages",
    "fr": "Prix : un curseur pour toutes les valeurs minimales. Couleurs avec Alt : pierres de passage, tablettes et d'autres langues du jeu",
    "es": "Precio: un control para todos los valores mínimos. Colores con Alt: piedras guía, tablillas y más idiomas del juego",
    "ru": "Проверка цены: один ползунок для всех минимумов. Цвета по Alt: путевые камни, плитки и другие языки игры",
    "ko": "가격 확인: 모든 최소 수치를 슬라이더 하나로. Alt 색상: 경로석, 서판, 더 많은 게임 언어",
    "zh-Hant": "查價：一個滑桿調整所有最低數值。Alt 上色：換界石、碑牌與更多遊戲語言"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: in the price check, the Minimum values slider lowers every minimum at once, from 100 down to 50% of the item's values. Then press Search prices. It is for this item only: your options don't change.",
          "fr": "Nouveau : dans la vérification de prix, le curseur Valeurs minimales baisse tous les minimums d'un coup, de 100 à 50 % des valeurs de l'objet. Appuyez ensuite sur Chercher les prix. C'est pour cet objet seulement : vos options ne changent pas.",
          "es": "Nuevo: en la consulta de precio, el control Valores mínimos baja todos los mínimos a la vez, del 100 al 50 % de los valores del objeto. Después pulse Buscar precios. Solo vale para este objeto: sus opciones no cambian.",
          "ru": "Новое: в проверке цены ползунок «Минимальные значения» снижает сразу все минимумы: от 100 до 50% значений предмета. Затем нажмите «Найти цены». Это только для текущего предмета: ваши настройки не меняются.",
          "ko": "새 기능: 가격 확인의 최소 수치 슬라이더로 모든 최소 수치를 아이템 수치의 100%에서 50%까지 한 번에 낮출 수 있습니다. 그런 다음 가격 검색을 누르세요. 이 아이템에만 적용되며 옵션은 바뀌지 않습니다.",
          "zh-Hant": "新功能：查價中的「最低數值」滑桿可一次調低所有最低數值，從物品數值的 100% 到 50%。接著按「搜尋價格」。僅適用於這件物品，您的選項不會改變。"
        },
        {
          "en": "New: hold Alt over a waystone or a tablet. Each line you marked in the map check takes its mark's colour on the game's own tooltip: brick, dangerous or wanted.",
          "fr": "Nouveau : maintenez Alt sur une pierre de passage ou une tablette. Chaque ligne que vous avez marquée dans la vérif. de carte prend la couleur de sa marque sur la fiche du jeu : brick, dangereux ou voulu.",
          "es": "Nuevo: mantenga Alt sobre una piedra guía o una tablilla. Cada línea que marcó en la revisión de mapa toma el color de su marca en la ficha del juego: injugable, peligroso o deseado.",
          "ru": "Новое: зажмите Alt, наведя курсор на путевой камень или плитку. Каждая строка, отмеченная в проверке карты, получает цвет своей отметки прямо в описании игры: непроходимое, опасное или желаемое.",
          "ko": "새 기능: 경로석이나 서판 위에서 Alt를 누르고 있으세요. 지도 확인에서 표시한 각 줄이 게임의 아이템 설명에서 표시 색상으로 바뀝니다: 불가, 위험, 원함.",
          "zh-Hant": "新功能：將游標移到換界石或碑牌上並按住 Alt。你在地圖檢查中標記過的每一行，會在遊戲的物品說明上顯示其標記的顏色：無法打、危險或想要。"
        },
        {
          "en": "New: the colours with Alt also work with the game in French, Spanish, Russian, Korean or Traditional Chinese. These languages couldn't be tested in the game: colours may be missing or wrong. Tell us on Discord whether it works or not, with a screenshot of the item's tooltip if you can.",
          "fr": "Nouveau : les couleurs avec Alt s'activent aussi avec le jeu en français, espagnol, russe, coréen ou chinois traditionnel. Ces langues n'ont pas pu être testées en jeu : des couleurs peuvent manquer ou être fausses. Dites-nous sur Discord si ça marche ou non, si possible avec une capture de la fiche de l'objet.",
          "es": "Nuevo: los colores con Alt también se activan con el juego en francés, español, ruso, coreano o chino tradicional. Estos idiomas no se han podido probar en el juego: pueden faltar colores o ser incorrectos. Díganos en Discord si funciona o no, si es posible con una captura de la ficha del objeto.",
          "ru": "Новое: цвета по Alt включены и для игры на французском, испанском, русском, корейском или традиционном китайском. Эти языки не удалось проверить в игре: цвета могут отсутствовать или быть неверными. Напишите нам в Discord, работает это или нет, по возможности со снимком описания предмета.",
          "ko": "새 기능: 프랑스어, 스페인어, 러시아어, 한국어, 중국어 번체 게임에서도 Alt 색상을 사용할 수 있습니다. 이 언어들은 게임에서 시험하지 못했습니다. 색상이 빠지거나 틀릴 수 있습니다. 작동하는지 아닌지 Discord에서 알려 주세요. 가능하면 아이템 설명의 스크린샷도 함께 보내 주세요.",
          "zh-Hant": "新功能：法文、西班牙文、俄文、韓文或繁體中文版遊戲現在也能使用 Alt 上色。這些語言未能在遊戲中測試：顏色可能缺少或有誤。請在 Discord 告訴我們是否正常運作，可以的話請附上物品說明的截圖。"
        },
        {
          "en": "Russian, Korean and Traditional Chinese need Windows' text recognition for that language. Without it, nothing is coloured: Options → Item check says how to add it. After each start, copy an item first, so that LazyPoe2 knows the game's language.",
          "fr": "Le russe, le coréen et le chinois traditionnel demandent la reconnaissance de texte de Windows pour cette langue. Sans elle, rien n'est coloré : Options → Vérif. des objets indique comment l'ajouter. Après chaque démarrage, copiez d'abord un objet, pour que LazyPoe2 connaisse la langue du jeu.",
          "es": "El ruso, el coreano y el chino tradicional necesitan el reconocimiento de texto de Windows para ese idioma. Sin él, nada se colorea: Opciones → Revisión de objetos explica cómo añadirlo. Después de cada inicio, copie primero un objeto para que LazyPoe2 sepa el idioma del juego.",
          "ru": "Для русского, корейского и традиционного китайского нужно распознавание текста Windows на этом языке. Без него ничего не окрашивается: в «Настройки → Проверка предмета» написано, как его добавить. После каждого запуска сначала скопируйте предмет, чтобы LazyPoe2 узнал язык игры.",
          "ko": "러시아어, 한국어, 중국어 번체는 해당 언어의 Windows 텍스트 인식이 필요합니다. 없으면 아무것도 색칠되지 않습니다. 추가 방법은 옵션 → 아이템 확인에 나와 있습니다. 시작할 때마다 먼저 아이템을 하나 복사해야 LazyPoe2가 게임 언어를 알 수 있습니다.",
          "zh-Hant": "俄文、韓文與繁體中文需要 Windows 具備該語言的文字辨識。沒有它就不會上色：「選項 → 物品檢查」中會說明如何新增。每次啟動後，請先複製一件物品，讓 LazyPoe2 得知遊戲語言。"
        },
        {
          "en": "New: when an item's tiers weren't seen, a small sign beside its name says so: release Alt and press it again. Numbers are also read better, so fewer lines stay without colour.",
          "fr": "Nouveau : quand les tiers d'un objet n'ont pas été vus, un petit signe à côté de son nom le dit : relâchez Alt et appuyez de nouveau. Les nombres sont aussi mieux lus : moins de lignes restent sans couleur.",
          "es": "Nuevo: cuando no se han visto los grados de un objeto, un pequeño aviso junto a su nombre lo indica: suelte Alt y vuelva a pulsarlo. Los números también se leen mejor: menos líneas se quedan sin color.",
          "ru": "Новое: если тиры предмета не удалось увидеть, об этом скажет небольшая подсказка рядом с названием: отпустите Alt и нажмите снова. Числа тоже читаются лучше: меньше строк остаётся без цвета.",
          "ko": "새 기능: 아이템의 등급이 보이지 않았으면 이름 옆의 작은 표시로 알려 줍니다. Alt를 놓았다가 다시 누르세요. 숫자도 더 잘 읽어 색이 빠지는 줄이 줄었습니다.",
          "zh-Hant": "新功能：若沒有看到物品的階層，名稱旁會出現小提示：請放開 Alt 再按一次。數字的辨識也有改善，沒上色的行會更少。"
        },
        {
          "en": "Better: Print Screen no longer removes the colours. Keep Alt held to take a picture of them.",
          "fr": "Mieux : Impr. écran n'enlève plus les couleurs. Gardez Alt enfoncé pour en faire une capture.",
          "es": "Mejor: Impr Pant ya no quita los colores. Mantenga Alt para hacer una captura de ellos.",
          "ru": "Лучше: Print Screen больше не убирает цвета. Чтобы сделать снимок, держите Alt зажатым.",
          "ko": "개선: Print Screen을 눌러도 색상이 사라지지 않습니다. Alt를 누른 채로 캡처하세요.",
          "zh-Hant": "改進：按 Print Screen 不再會移除顏色。按住 Alt 即可截圖。"
        },
        {
          "en": "Fixed: with the Runeshape Combinations window open, Alt + B prices its rewards, and no longer the loot on the ground.",
          "fr": "Corrigé : avec la fenêtre des combinaisons Runeshape ouverte, Alt + B donne le prix de ses récompenses, et plus celui des objets au sol.",
          "es": "Corregido: con la ventana de combinaciones Runeshape abierta, Alt + B muestra el precio de sus recompensas, y ya no el de los objetos del suelo.",
          "ru": "Исправлено: при открытом окне сочетаний Runeshape Alt + B показывает цены его наград, а не предметов на земле.",
          "ko": "수정: Runeshape 조합 창이 열려 있으면 Alt + B가 바닥의 아이템이 아니라 창의 보상 가격을 표시합니다.",
          "zh-Hant": "修正：開啟 Runeshape 組合視窗時，Alt + B 會顯示其中獎勵的價格，而不再是地上物品的價格。"
        },
        {
          "en": "Fixed: some minimum percentages were rounded one too low (57% of 100 was searched from 56).",
          "fr": "Corrigé : certains pourcentages des minimums étaient arrondis un point trop bas (57 % de 100 était cherché à partir de 56).",
          "es": "Corregido: algunos porcentajes de los mínimos se redondeaban un punto por debajo (57 % de 100 se buscaba desde 56).",
          "ru": "Исправлено: некоторые проценты минимумов округлялись на единицу ниже (57% от 100 искалось от 56).",
          "ko": "수정: 일부 최소 수치 비율이 1 낮게 반올림되던 문제(100의 57%를 56부터 검색).",
          "zh-Hant": "修正：部分最低數值的百分比會少 1（100 的 57% 從 56 開始搜尋）。"
        },
        {
          "en": "Good to know: the Alt colours in languages other than English, and Alt + B on the Runeshape window, haven't been tried in the game itself yet. If something looks wrong, please tell us on Discord.",
          "fr": "À savoir : les couleurs avec Alt dans les langues autres que l'anglais, et Alt + B sur la fenêtre Runeshape, n'ont pas encore été essayées en jeu. Si quelque chose semble faux, dites-le-nous sur Discord.",
          "es": "Tenga en cuenta: los colores con Alt en idiomas distintos del inglés, y Alt + B en la ventana Runeshape, todavía no se han probado en el juego. Si algo parece incorrecto, díganoslo en Discord.",
          "ru": "Важно: цвета по Alt на языках, кроме английского, и Alt + B в окне Runeshape ещё не проверялись в самой игре. Если что-то выглядит неверно, напишите нам в Discord.",
          "ko": "알아 두세요: 영어 외 언어의 Alt 색상과 Runeshape 창의 Alt + B는 아직 게임에서 직접 시험하지 않았습니다. 이상한 점이 있으면 Discord에서 알려 주세요.",
          "zh-Hant": "請注意：英文以外語言的 Alt 上色，以及 Runeshape 視窗的 Alt + B，尚未在遊戲中實際試過。如有異常，請在 Discord 告訴我們。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.59",
  "kind": "fixes",
  "title": {
    "en": "The trade site now limits searches without an account",
    "fr": "Le site d'échange limite maintenant les recherches sans compte",
    "es": "El sitio de comercio ahora limita las búsquedas sin cuenta",
    "ru": "Торговый сайт теперь ограничивает поиски без аккаунта",
    "ko": "이제 거래소가 계정 없는 검색을 제한합니다",
    "zh-Hant": "交易網站現在會限制沒有帳號的搜尋"
  },
  "sections": [
    {
      "items": [
        {
          "en": "What happened: on 30 December 2026, the official trade site became much stricter with searches sent without an account. It answers “Query is too complex” to most of them, even searches that worked that morning. LazyPoe2 can't lift that limit.",
          "fr": "Ce qui s'est passé : le 30 décembre 2026, le site d'échange officiel est devenu beaucoup plus strict avec les recherches envoyées sans compte. Il répond « Query is too complex » à la plupart, même à des recherches qui marchaient le matin même. LazyPoe2 ne peut pas lever cette limite.",
          "es": "Qué ha pasado: el 30 de diciembre de 2026, el sitio de comercio oficial se volvió mucho más estricto con las búsquedas enviadas sin cuenta. Responde «Query is too complex» a la mayoría, incluso a búsquedas que funcionaban esa misma mañana. LazyPoe2 no puede quitar ese límite.",
          "ru": "Что случилось: 30 декабря 2026 года официальный торговый сайт стал намного строже к поискам без аккаунта. На большинство из них он отвечает «Query is too complex», даже на те, что работали тем же утром. LazyPoe2 не может снять это ограничение.",
          "ko": "무슨 일이 있었나: 2026년 12월 30일, 공식 거래소가 계정 없이 보낸 검색에 훨씬 엄격해졌습니다. 그날 아침까지 되던 검색을 포함해 대부분에 “Query is too complex”라고 응답합니다. LazyPoe2가 이 제한을 풀 수는 없습니다.",
          "zh-Hant": "發生了什麼：2026 年 12 月 30 日，官方交易網站對沒有帳號的搜尋變得嚴格許多。大多數搜尋都會得到「Query is too complex」，連當天早上還能用的搜尋也一樣。LazyPoe2 無法解除此限制。"
        },
        {
          "en": "What to do: save your trade-site login in Options → Price check. Without one, only very light searches still pass: about two modifiers, and no DPS. The login is optional and at your own risk: read the notes above its field first.",
          "fr": "Que faire : enregistrez votre connexion au site d'échange dans Options → Prix. Sans elle, seules les recherches très légères passent encore : environ deux modificateurs, et pas de DPS. La connexion est facultative et à vos risques : lisez d'abord les notes au-dessus de son champ.",
          "es": "Qué hacer: guarde su sesión del sitio de comercio en Opciones → Consulta de precio. Sin ella, solo pasan las búsquedas muy ligeras: unos dos modificadores, y sin DPS. La sesión es opcional y bajo su propio riesgo: lea antes las notas que hay encima de su campo.",
          "ru": "Что делать: сохраните вход на торговый сайт в «Настройки → Проверка цены». Без него проходят только очень лёгкие поиски: около двух свойств и без DPS. Вход необязателен и используется на ваш риск: сначала прочитайте примечания над его полем.",
          "ko": "해결 방법: 옵션 → 가격 확인에서 거래소 로그인을 저장하세요. 로그인이 없으면 속성 두 개 정도에 DPS가 없는 아주 가벼운 검색만 됩니다. 로그인은 선택 사항이며 위험은 본인이 부담합니다. 먼저 입력란 위의 안내를 읽어 주세요.",
          "zh-Hant": "該怎麼做：在「選項 → 查價」儲存您的交易網站登入。沒有登入時，只有非常輕量的搜尋能通過：大約兩個詞綴，且不含 DPS。登入為選用，風險自負：請先閱讀其欄位上方的說明。"
        },
        {
          "en": "New: when the site refuses a search for that, the price check and Advanced Trading say why, with a button to the login's setting and one that opens the same search on the trade site.",
          "fr": "Nouveau : quand le site refuse une recherche pour cette raison, la vérification de prix et l'Échange avancé disent pourquoi, avec un bouton vers le réglage de connexion et un autre qui ouvre la même recherche sur le site d'échange.",
          "es": "Nuevo: cuando el sitio rechaza una búsqueda por eso, la consulta de precio y el Comercio avanzado dicen por qué, con un botón al ajuste de la sesión y otro que abre la misma búsqueda en el sitio de comercio.",
          "ru": "Новое: когда сайт отклоняет поиск по этой причине, проверка цены и расширенная торговля объясняют почему и дают две кнопки: к настройке входа и к тому же поиску на торговом сайте.",
          "ko": "새 기능: 사이트가 이 때문에 검색을 거부하면 가격 확인과 고급 거래가 이유를 알려 주고, 로그인 설정으로 가는 버튼과 같은 검색을 거래소에서 여는 버튼을 보여 줍니다.",
          "zh-Hant": "新功能：當網站因此拒絕搜尋時，查價與進階交易會說明原因，並提供前往登入設定的按鈕，以及在交易網站開啟相同搜尋的按鈕。"
        },
        {
          "en": "New: when your saved login has expired, the first search refused for it says so. Log in on pathofexile.com, then save your new POESESSID.",
          "fr": "Nouveau : quand votre connexion enregistrée a expiré, la première recherche refusée à cause de cela vous le dit. Connectez-vous sur pathofexile.com, puis enregistrez votre nouveau POESESSID.",
          "es": "Nuevo: cuando su sesión guardada ha caducado, la primera búsqueda rechazada por ello se lo dice. Inicie sesión en pathofexile.com y guarde su nuevo POESESSID.",
          "ru": "Новое: если срок действия сохранённого входа истёк, об этом скажет первый же отклонённый из-за этого поиск. Войдите на pathofexile.com и сохраните новый POESESSID.",
          "ko": "새 기능: 저장된 로그인이 만료되면 그 때문에 거부된 첫 검색에서 바로 알려 줍니다. pathofexile.com에 로그인한 뒤 새 POESESSID를 저장하세요.",
          "zh-Hant": "新功能：當您儲存的登入過期時，第一個因此被拒絕的搜尋就會告訴您。請登入 pathofexile.com，然後儲存新的 POESESSID。"
        },
        {
          "en": "Better: a total and its only modifier, such as “total maximum Mana: 276” and “+276 to maximum Mana”, are now sent once instead of twice. The results are the same, and the search is lighter.",
          "fr": "Mieux : un total et son seul modificateur, comme « Mana maximal total : 276 » et « +276 au Mana maximum », ne sont plus envoyés deux fois. Les résultats sont les mêmes, et la recherche est plus légère.",
          "es": "Mejor: un total y su único modificador, como «maná máximo total: 276» y «+276 al maná máximo», ya no se envían dos veces. Los resultados son los mismos y la búsqueda es más ligera.",
          "ru": "Лучше: сумма и её единственное свойство, например «всего к максимуму маны: 276» и «+276 к максимуму маны», теперь отправляются один раз, а не два. Результаты те же, а поиск легче.",
          "ko": "개선: “총 마나 최대치: 276”과 “최대 마나 +276”처럼 합계와 그 유일한 속성을 이제 두 번이 아니라 한 번만 보냅니다. 결과는 같고 검색은 더 가벼워집니다.",
          "zh-Hant": "改進：總計與其唯一的詞綴（例如「總最大魔力：276」與「+276 最大魔力」）現在只送出一次，不再重複。結果相同，搜尋更輕量。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.58",
  "kind": "features",
  "title": {
    "en": "Hold Alt: your marks colour the game's own tooltip",
    "fr": "Maintenez Alt : vos marques colorent la fiche du jeu",
    "es": "Mantenga Alt: sus marcas colorean la ficha del juego",
    "ru": "Зажмите Alt: ваши отметки окрашивают описание предмета в игре",
    "ko": "Alt를 누르고 있으면 내 표시가 게임의 아이템 설명에 색을 입힙니다",
    "zh-Hant": "按住 Alt：你的標記會為遊戲的物品說明上色"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: hold Alt over an item in the game. The modifiers you marked take their colours on the game's own tooltip, and the T1 and T2 labels turn gold. It is on by default: to turn it off or change it, Options → Item check.",
          "fr": "Nouveau : maintenez Alt sur un objet en jeu. Les modificateurs que vous avez marqués prennent leur couleur sur la fiche du jeu, et les étiquettes T1 et T2 passent en doré. C'est allumé par défaut : pour l'éteindre ou le régler, Options → Vérif. des objets.",
          "es": "Nuevo: mantenga Alt sobre un objeto en el juego. Los modificadores que ha marcado toman su color en la ficha del juego, y las etiquetas T1 y T2 se vuelven doradas. Está activado por defecto: para desactivarlo o ajustarlo, Opciones → Revisión de objetos.",
          "ru": "Новое: зажмите Alt, наведя курсор на предмет в игре. Отмеченные вами свойства получают свои цвета прямо в описании игры, а метки T1 и T2 становятся золотыми. Включено по умолчанию: отключить или настроить можно в «Настройки → Проверка предмета».",
          "ko": "새 기능: 게임에서 아이템 위에 커서를 두고 Alt를 누르고 있으세요. 표시해 둔 속성이 게임의 아이템 설명에서 해당 색상으로 바뀌고, T1과 T2 표시는 금색이 됩니다. 기본으로 켜져 있으며, 옵션 → 아이템 확인에서 끄거나 바꿀 수 있습니다.",
          "zh-Hant": "新功能：在遊戲中將游標移到物品上並按住 Alt。你標記過的詞綴會在遊戲的物品說明上顯示其顏色，T1 與 T2 標籤則變成金色。預設開啟：可在「選項 → 物品檢查」中關閉或調整。"
        },
        {
          "en": "Its limits: the game in English, and rare or magic items only. If nothing is coloured, click in the game first; on a slower computer, make the delay longer in the same options.",
          "fr": "Ses limites : le jeu en anglais, et les objets rares ou magiques seulement. Si rien n'est coloré, cliquez d'abord dans le jeu ; sur un ordinateur plus lent, augmentez le délai dans les mêmes options.",
          "es": "Sus límites: el juego en inglés, y solo objetos raros o mágicos. Si nada se colorea, haga clic primero en el juego; en un ordenador más lento, aumente la espera en las mismas opciones.",
          "ru": "Ограничения: игра на английском, только редкие и волшебные предметы. Если ничего не окрашивается, сначала щёлкните в игре; на более медленном компьютере увеличьте задержку в тех же настройках.",
          "ko": "제한 사항: 영어 게임, 희귀 또는 마법 아이템만 됩니다. 아무것도 색칠되지 않으면 먼저 게임 안을 클릭하세요. 느린 컴퓨터에서는 같은 옵션에서 대기 시간을 늘리세요.",
          "zh-Hant": "限制：遊戲須為英文版，且僅限稀有或魔法物品。如果沒有上色，請先點一下遊戲；較慢的電腦請在同一處選項中增加延遲。"
        },
        {
          "en": "One press of Alt reads the screen once. LazyPoe2 sends no key, never touches the clipboard, and keeps no picture unless you record a problem.",
          "fr": "Un appui sur Alt lit l'écran une fois. LazyPoe2 n'envoie aucune touche, ne touche jamais au presse-papiers et ne garde aucune image, sauf si vous enregistrez un problème.",
          "es": "Una pulsación de Alt lee la pantalla una vez. LazyPoe2 no envía ninguna tecla, nunca toca el portapapeles y no guarda ninguna imagen, salvo si graba un problema.",
          "ru": "Одно нажатие Alt читает экран один раз. LazyPoe2 не отправляет клавиш, никогда не трогает буфер обмена и не сохраняет снимков, если вы не записываете проблему.",
          "ko": "Alt를 한 번 누를 때마다 화면을 한 번만 읽습니다. LazyPoe2는 어떤 키도 보내지 않고, 클립보드를 절대 건드리지 않으며, 문제를 기록할 때가 아니면 이미지를 보관하지 않습니다.",
          "zh-Hant": "每按一次 Alt 只讀取畫面一次。LazyPoe2 不會送出任何按鍵，絕不動用剪貼簿，除非你正在記錄問題，否則也不會保留任何圖片。"
        },
        {
          "en": "New: implicits can be marked and given gear score points, by their value. Click one in the item check. They have no points until you type some, so your scores don't change by themselves.",
          "fr": "Nouveau : les implicites peuvent être marqués et recevoir des points de score d'équipement, selon leur valeur. Cliquez sur l'un d'eux dans la vérif. d'objet. Ils n'ont aucun point tant que vous n'en donnez pas : vos scores ne changent pas tout seuls.",
          "es": "Nuevo: los implícitos se pueden marcar y recibir puntos de puntuación de equipo, según su valor. Haga clic en uno en la revisión de objetos. No tienen puntos hasta que usted los escriba, así que sus puntuaciones no cambian solas.",
          "ru": "Новое: собственные свойства (implicit) можно отмечать и давать им очки оценки экипировки в зависимости от значения. Щёлкните такое свойство в проверке предмета. Пока вы не зададите очки, их нет, поэтому ваши оценки сами не изменятся.",
          "ko": "새 기능: 고정 속성도 값에 따라 표시하고 장비 점수를 줄 수 있습니다. 아이템 확인에서 고정 속성을 클릭하세요. 직접 입력하기 전에는 점수가 없으므로 기존 점수가 저절로 바뀌지 않습니다.",
          "zh-Hant": "新功能：固定詞綴可依數值標記，並給予裝備評分的分數。在物品檢查中點擊固定詞綴即可。在你輸入之前不會有分數，因此原有評分不會自行改變。"
        },
        {
          "en": "Better: when you compare two items, a changed line is green when it is better and red when it is worse. It keeps its usual colour when LazyPoe2 can't be sure.",
          "fr": "Mieux : quand vous comparez deux objets, une ligne qui change est verte si elle est meilleure, rouge si elle est moins bonne. Elle garde sa couleur habituelle quand LazyPoe2 ne peut pas en être sûr.",
          "es": "Mejor: al comparar dos objetos, una línea que cambia es verde si mejora y roja si empeora. Conserva su color habitual cuando LazyPoe2 no puede estar seguro.",
          "ru": "Лучше: при сравнении двух предметов изменившаяся строка зелёная, если стало лучше, и красная, если хуже. Она сохраняет обычный цвет, когда LazyPoe2 не уверен.",
          "ko": "개선: 두 아이템을 비교할 때 바뀐 줄이 더 좋으면 초록색, 더 나쁘면 빨간색으로 표시됩니다. LazyPoe2가 확신할 수 없으면 평소 색상을 유지합니다.",
          "zh-Hant": "改進：比較兩件物品時，變好的行顯示為綠色，變差的行顯示為紅色。LazyPoe2 無法確定時，則保留平常的顏色。"
        },
        {
          "en": "Good to know: the Alt colours were tried in the game on rare gear, and only on screenshots for magic items. Jewels, flasks, charms, relics and tablets were never tried. Implicit marks and comparison colours were tried on sample items only.",
          "fr": "À savoir : les couleurs avec Alt ont été essayées en jeu sur de l'équipement rare, et seulement sur des captures d'écran pour les objets magiques. Joyaux, flacons, charmes, reliques et tablettes n'ont jamais été essayés. Les marques des implicites et les couleurs de la comparaison n'ont été essayées que sur des objets d'exemple.",
          "es": "Tenga en cuenta: los colores con Alt se han probado en el juego con equipo raro, y solo con capturas de pantalla para los objetos mágicos. Las joyas, los frascos, los viales, las reliquias y las tablillas nunca se han probado. Las marcas de los implícitos y los colores de la comparación solo se han probado con objetos de ejemplo.",
          "ru": "Важно: цвета по Alt проверялись в игре на редкой экипировке, а для волшебных предметов только на снимках экрана. Самоцветы, флаконы, обереги, реликвии и плитки не проверялись. Отметки собственных свойств и цвета сравнения проверялись только на примерах предметов.",
          "ko": "알아 두세요: Alt 색상은 게임에서 희귀 장비로 시험했고, 마법 아이템은 스크린샷으로만 시험했습니다. 주얼, 플라스크, 호신부, 유물, 서판은 시험한 적이 없습니다. 고정 속성 표시와 비교 색상은 예시 아이템으로만 시험했습니다.",
          "zh-Hant": "請注意：Alt 上色已在遊戲中以稀有裝備試過，魔法物品則僅以螢幕截圖試過。珠寶、藥劑、護符、聖物與碑牌從未試過。固定詞綴的標記與比較的顏色僅以範例物品試過。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.57",
  "kind": "features",
  "title": {
    "en": "Wealth reads 12 more stash tabs, and the gear score shows an item's potential",
    "fr": "Richesse : 12 onglets du coffre de plus, et le potentiel dans le score d'équipement",
    "es": "Riqueza: 12 pestañas del alijo más, y el potencial en la puntuación de equipo",
    "ru": "«Богатство» читает ещё 12 вкладок тайника, а оценка экипировки показывает потенциал",
    "ko": "재산: 보관함 탭 12개 추가 지원, 장비 점수에는 잠재력 표시",
    "zh-Hant": "財富可多讀取 12 種倉庫頁，裝備評分顯示物品潛力"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: besides Currency, Wealth now reads Expedition, Breach (Catalysts), Abyss, Fragments, Essences, Delirium, Ritual, Runes, Kalguuran Runes, Soul Cores, Idols and Ancient Augments.",
          "fr": "Nouveau : en plus des devises, Richesse lit maintenant Expédition, Brèche (catalyseurs), Abysse, Fragments, Essences, Délire, Rituel, Runes, Runes kalguuranes, Noyaux d'âme, Idoles et Renforts anciens.",
          "es": "Nuevo: además de los objetos monetarios, Riqueza lee ahora Expedición, Fisura (catalizadores), Abismo, Fragmentos, Esencias, Delirio, Ritual, Runas, Runas kalguranas, Núcleos de alma, Ídolos y Aumentos antiguos.",
          "ru": "Новое: кроме валюты, «Богатство» теперь читает вкладки «Экспедиция», «Разлом» (катализаторы), «Бездна», «Фрагменты», «Сущности», «Делириум», «Ритуал», «Руны», «Калгууранские руны», «Ядра душ», «Идолы» и «Древние усилители».",
          "ko": "새 기능: 이제 재산은 화폐 외에 탐험, 균열(기폭제), 심연, 조각, 에센스, 환영, 의식, 룬, 칼구르 룬, 영혼 핵, 우상, 고대 강화물 탭도 읽습니다.",
          "zh-Hant": "新功能：除了通貨，財富現在也能讀取探險、裂痕（催化劑）、深淵、碎片、精髓、譫妄、祭祀、符文、卡爾葛符文、靈魂核心、魔偶與遠古強化物。"
        },
        {
          "en": "How: open one of these tabs, or one of its pages, in the game, then click Refresh in Wealth. It recognises the tab and adds it to your total. One tab of each kind is kept per league, except Currency, which can have several.",
          "fr": "Comment faire : ouvrez l'un de ces onglets, ou l'une de ses pages, en jeu, puis cliquez sur Actualiser dans Richesse. L'onglet est reconnu et ajouté à votre total. Un seul onglet de chaque sorte est gardé par ligue, sauf les devises, qui peuvent en avoir plusieurs.",
          "es": "Cómo: abra una de estas pestañas, o una de sus páginas, en el juego y haga clic en Actualizar en Riqueza. La pestaña se reconoce y se suma al total. Se guarda una sola pestaña de cada tipo por liga, salvo la de objetos monetarios, que pueden ser varias.",
          "ru": "Как это сделать: откройте в игре одну из этих вкладок или её страницу и нажмите «Обновить» в «Богатстве». Вкладка распознаётся и добавляется к общей сумме. Для каждой лиги хранится по одной вкладке каждого вида, а вкладок валюты может быть несколько.",
          "ko": "사용법: 게임에서 이 탭 중 하나 또는 그 안의 페이지를 연 다음 재산에서 새로 고침을 누르세요. 탭을 알아보고 합계에 더합니다. 리그마다 종류별로 탭 하나만 저장되며, 화폐 탭은 여러 개도 됩니다.",
          "zh-Hant": "使用方式：在遊戲中開啟其中一個倉庫頁或其分頁，然後在財富中按「重新整理」。系統會辨識該頁並計入總額。每個聯盟每種倉庫頁只保留一個，通貨頁則可以有多個。"
        },
        {
          "en": "Not read yet: Wombgifts (Breach), Tablets and Trials (Fragments). “Unknown” means a count that couldn't be read: it isn't in the total. If a number is wrong, tell us on Discord with a screenshot.",
          "fr": "Pas encore lus : Wombgifts (Brèche), Tablets et Trials (Fragments). « Inconnu » veut dire qu'une quantité n'a pas pu être lue : elle n'est pas comptée dans le total. Si un nombre est faux, signalez-le sur Discord avec une capture d'écran.",
          "es": "Todavía no se leen: Wombgifts (Fisura), Tablets y Trials (Fragmentos). «Desconocida» indica una cantidad que no se pudo leer: no cuenta en el total. Si un número es erróneo, avísenos en Discord con una captura de pantalla.",
          "ru": "Пока не читаются: Wombgifts («Разлом»), Tablets и Trials («Фрагменты»). «Неизвестно» означает, что количество не удалось прочитать: в сумму оно не входит. Если число неверное, сообщите нам в Discord и приложите снимок экрана.",
          "ko": "아직 읽지 못하는 페이지: Wombgifts(균열), Tablets와 Trials(조각). “알 수 없음”은 수량을 읽지 못했다는 뜻이며 합계에 포함되지 않습니다. 숫자가 틀리면 스크린샷과 함께 Discord로 알려 주세요.",
          "zh-Hant": "尚未支援：Wombgifts（裂痕）、Tablets 與 Trials（碎片）。「不明」表示無法讀取該數量，不會計入總額。若數字有誤，請附上螢幕截圖在 Discord 告訴我們。"
        },
        {
          "en": "New: the gear score of an unfinished item also shows its potential, the score it would have if its free slots were filled with modifiers as good as the ones it has. It is an estimate, not a promise.",
          "fr": "Nouveau : le score d'équipement d'un objet pas fini affiche aussi son potentiel, le score qu'il aurait si ses emplacements libres étaient remplis par des modificateurs aussi bons que ceux qu'il a. C'est une estimation, pas une promesse.",
          "es": "Nuevo: la puntuación de equipo de un objeto sin terminar muestra también su potencial, la puntuación que tendría si sus espacios libres se llenaran con modificadores tan buenos como los que tiene. Es una estimación, no una promesa.",
          "ru": "Новое: у незаконченного предмета рядом с оценкой экипировки виден потенциал — оценка, которая была бы, если заполнить свободные места такими же хорошими свойствами, как уже имеющиеся. Это приблизительная оценка, а не обещание.",
          "ko": "새 기능: 완성되지 않은 아이템은 장비 점수 옆에 잠재력도 표시합니다. 빈칸이 지금 있는 속성만큼 좋은 속성으로 채워졌을 때의 점수입니다. 예상치일 뿐 보장은 아닙니다.",
          "zh-Hant": "新功能：未完成的物品會在裝備評分旁顯示潛力，也就是空位都填上與現有詞綴同樣好的詞綴時的評分。這只是估計，並非保證。"
        },
        {
          "en": "Changed: when an item has a potential, its verdict and colour now follow it, so an unfinished item can look better than before. Your points and score ranges haven't changed: adjust them in Options → Item check.",
          "fr": "Changement : quand un objet a un potentiel, son verdict et sa couleur le suivent désormais. Un objet pas fini peut donc paraître meilleur qu'avant. Vos points et vos seuils n'ont pas changé : réglez-les dans Options → Vérif. des objets.",
          "es": "Cambio: cuando un objeto tiene potencial, su veredicto y su color lo siguen ahora, así que un objeto sin terminar puede parecer mejor que antes. Sus puntos e intervalos no han cambiado: ajústelos en Opciones → Revisión de objetos.",
          "ru": "Изменено: если у предмета есть потенциал, вердикт и цвет теперь зависят от него, поэтому незаконченный предмет может выглядеть лучше, чем раньше. Ваши очки и границы оценок не изменились: их можно настроить в разделе «Настройки → Проверка предмета».",
          "ko": "변경: 잠재력이 있는 아이템은 이제 평가와 색상이 잠재력을 따릅니다. 그래서 완성되지 않은 아이템이 전보다 좋게 보일 수 있습니다. 설정한 점수와 구간은 그대로이며, 옵션 → 아이템 확인에서 조정할 수 있습니다.",
          "zh-Hant": "變更：物品若有潛力，評價與顏色現在會依潛力決定，因此未完成的物品可能看起來比以前好。您的分數與評分區間沒有改變，可在「選項 → 物品檢查」調整。"
        },
        {
          "en": "Good to know: none of this has been tried in the game itself yet, only on screenshots and sample items. Wealth reads best in a game window 1440 px high: at other sizes, compare the numbers with the game.",
          "fr": "À savoir : rien de tout cela n'a encore été essayé en jeu, seulement sur des captures d'écran et des objets d'exemple. Richesse lit au mieux un jeu affiché en 1440 px de haut : aux autres tailles, comparez les nombres avec le jeu.",
          "es": "Tenga en cuenta: nada de esto se ha probado todavía en el juego, solo con capturas de pantalla y objetos de ejemplo. Riqueza lee mejor con una ventana del juego de 1440 px de alto: con otros tamaños, compare los números con el juego.",
          "ru": "Важно: в самой игре всё это пока не проверялось, только на снимках экрана и примерах предметов. Лучше всего «Богатство» читает окно игры высотой 1440 пикселей: при других размерах сверяйте числа с игрой.",
          "ko": "알아 두세요: 아직 게임에서 직접 시험하지 않았고, 스크린샷과 예시 아이템으로만 시험했습니다. 재산은 게임 창 높이가 1440픽셀일 때 가장 잘 읽습니다. 다른 크기에서는 숫자를 게임과 비교해 보세요.",
          "zh-Hant": "請注意：以上功能尚未在遊戲中實際試用，僅以螢幕截圖與範例物品測試過。遊戲視窗高度為 1440 像素時，財富的讀取效果最佳；其他尺寸請與遊戲中的數字核對。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.56",
  "kind": "features",
  "title": {
    "en": "Price check: waystones by their tier and stats, uniques by their Corrupted state",
    "fr": "Prix : les pierres de téléportation par palier et stats, les uniques selon leur état Corrompu",
    "es": "Consulta de precio: piedras guía por grado y estadísticas, únicos según estén corruptos o no",
    "ru": "Проверка цены: путевые камни по уровню и показателям, уникальные предметы с учётом осквернения",
    "ko": "가격 확인: 경로석은 등급과 수치로, 고유 아이템은 타락 여부로",
    "zh-Hant": "查價：換界石依階級與數值，傳奇物品依是否已汙染"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Changed: a waystone is now searched by its exact tier and by the stats it shows, such as item rarity, pack size or drop chance, each from its own value. Its modifiers are still in the list, unticked.",
          "fr": "Changement : une pierre de téléportation est maintenant cherchée par son palier exact et par les stats qu'elle affiche, comme la rareté des objets, la taille des groupes ou les chances d'en trouver, chacune à partir de sa valeur. Ses modificateurs restent dans la liste, décochés.",
          "es": "Cambio: una piedra guía se busca ahora por su grado exacto y por las estadísticas que muestra, como la rareza de objetos, el tamaño de los grupos o la probabilidad de que caigan piedras guía, cada una a partir de su valor. Sus modificadores siguen en la lista, sin marcar.",
          "ru": "Изменено: путевой камень теперь ищется по точному уровню и по показателям, которые на нём видны, например редкость предметов, размер групп или шанс выпадения, каждый от своего значения. Его свойства остаются в списке, но не отмечены.",
          "ko": "변경: 이제 경로석은 정확한 등급과 표시된 수치(아이템 희귀도, 무리 규모, 출현 확률 등)로 검색하며, 각 수치는 그 값 이상으로 찾습니다. 속성은 선택되지 않은 채 목록에 남아 있습니다.",
          "zh-Hant": "變更：換界石現在以完全相符的階級及其顯示的數值（如物品稀有度、怪群大小、掉落機率）搜尋，各數值以其數字為下限。詞綴仍在清單中，但不勾選。"
        },
        {
          "en": "Changed: a corrupted unique is now searched among corrupted copies, any other unique among uncorrupted ones. A note under Corrupted says so.",
          "fr": "Changement : un unique corrompu est maintenant cherché parmi les exemplaires corrompus, les autres uniques parmi ceux qui ne le sont pas. Une note sous Corrompu le dit.",
          "es": "Cambio: un único corrupto se busca ahora entre copias corruptas, y cualquier otro único entre las no corruptas. Una nota bajo Corrupto lo indica.",
          "ru": "Изменено: осквернённый уникальный предмет теперь ищется среди осквернённых экземпляров, остальные — среди неосквернённых. Об этом говорит примечание под «Осквернено».",
          "ko": "변경: 이제 타락한 고유 아이템은 타락한 매물 중에서, 그 외의 고유 아이템은 타락하지 않은 매물 중에서 검색합니다. 타락 항목 아래에 안내문이 표시됩니다.",
          "zh-Hant": "變更：已汙染的傳奇物品現在只在已汙染的刊登中搜尋，其他傳奇物品則在未汙染的刊登中搜尋。「已汙染」下方會有說明。"
        },
        {
          "en": "No result, or too few? Untick a row, lower a slider, or for a unique set Corrupted to “With or without”, then search again.",
          "fr": "Aucun résultat, ou trop peu ? Décochez une ligne, baissez un curseur ou, pour un unique, mettez Corrompu sur « Avec ou sans », puis relancez la recherche.",
          "es": "¿Ningún resultado, o muy pocos? Desmarque una fila, baje un control deslizante o, para un único, ponga Corrupto en «Con o sin», y vuelva a buscar.",
          "ru": "Ничего не найдено или слишком мало? Снимите отметку со строки, сдвиньте ползунок ниже или, для уникального предмета, выберите у «Осквернено» вариант «С ним или без» и повторите поиск.",
          "ko": "결과가 없거나 너무 적나요? 줄 하나를 선택 해제하거나, 슬라이더를 낮추거나, 고유 아이템이라면 타락을 “있거나 없거나”로 바꾼 뒤 다시 검색하세요.",
          "zh-Hant": "沒有結果或結果太少？取消勾選一列、調低滑桿，或將傳奇物品的「已汙染」設為「不限」，然後再搜尋一次。"
        },
        {
          "en": "Prefer it as before? Options → Price check: “Corrupted, for uniques, at first” and “Waystones: ticked at first”.",
          "fr": "Vous préfériez avant ? Options → Prix : « Corrompu, pour les uniques, au départ » et « Pierres de téléportation : coché au départ ».",
          "es": "¿Lo prefiere como antes? Opciones → Consulta de precio: «Corrupto, para los únicos, al inicio» y «Piedras guía: marcado al inicio».",
          "ru": "Хотите, как раньше? В разделе «Настройки → Проверка цены» есть настройки «„Осквернено“ у уникальных предметов сначала» и «Путевые камни: что отмечено сначала».",
          "ko": "이전 방식이 좋으신가요? 옵션 → 가격 확인에서 “고유 아이템의 타락 상태, 처음 설정”과 “경로석: 처음에 선택되는 줄”을 바꾸세요.",
          "zh-Hant": "想恢復原本的方式？選項 → 查價：「傳奇物品的『已汙染』初始設定」與「換界石：預先勾選的項目」。"
        },
        {
          "en": "Good to know: this was tested with sample items and a few real searches on the trade site, not in the game yet. Tell us if a price looks wrong.",
          "fr": "À savoir : cela a été testé avec des objets d'exemple et quelques vraies recherches sur le site d'échange, pas encore en jeu. Dites-nous si un prix vous paraît faux.",
          "es": "Tenga en cuenta: esto se ha probado con objetos de ejemplo y algunas búsquedas reales en el sitio de comercio, todavía no en el juego. Avísenos si un precio le parece incorrecto.",
          "ru": "Важно: это проверено на примерах предметов и в нескольких настоящих поисках на торговом сайте, но пока не в самой игре. Сообщите нам, если цена кажется неверной.",
          "ko": "알아 두세요: 예시 아이템과 거래소에서의 실제 검색 몇 번으로 시험했으며, 아직 게임에서는 시험하지 않았습니다. 가격이 이상해 보이면 알려 주세요.",
          "zh-Hant": "請注意：此功能僅以範例物品及交易網站上的幾次實際搜尋測試過，尚未在遊戲中測試。若價格看起來不對，請告訴我們。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.55",
  "kind": "features",
  "title": {
    "en": "Heart of the Well with Alt + B, and prices, profiles, notes and Wealth fixed",
    "fr": "Le Cœur du Puits avec Alt + B, et des corrections pour les prix, les profils, les notes et la Richesse",
    "es": "Corazón del pozo con Alt + B, y correcciones en precios, perfiles, notas y Riqueza",
    "ru": "«Сердце Колодца» по Alt + B и исправления в ценах, профилях, заметках и богатстве",
    "ko": "Alt + B로 보는 우물의 심장, 그리고 가격·프로필·메모·재산 수정",
    "zh-Hant": "Alt + B 支援水井之心，並修正查價、設定檔、筆記與財富"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New: at the Well of Souls, Alt + B recognises Heart of the Well. It shows the range of each option and where its value falls, and one click opens the whole list of its modifiers. Pin the window to keep it while you play.",
          "fr": "Nouveau : au Puits des âmes, Alt + B reconnaît Le Cœur du Puits. Il montre la plage de chaque choix et où se situe sa valeur, et un clic ouvre la liste complète de ses modificateurs. Épinglez la fenêtre pour la garder pendant que vous jouez.",
          "es": "Nuevo: en el Pozo de las almas, Alt + B reconoce Corazón del pozo. Muestra el intervalo de cada opción y en qué punto está su valor, y un clic abre la lista completa de sus modificadores. Fije la ventana para conservarla mientras juega.",
          "ru": "Новое: у Колодца душ Alt + B распознаёт «Сердце Колодца». Видны диапазон каждого варианта и место значения в нём, а один щелчок открывает полный список свойств. Закрепите окно, чтобы оно оставалось во время игры.",
          "ko": "새 기능: 영혼의 우물에서 Alt + B가 우물의 심장을 인식합니다. 각 선택지의 범위와 그 안에서 수치의 위치를 보여 주고, 한 번 클릭하면 전체 속성 목록이 열립니다. 게임하는 동안 유지하려면 창을 고정하세요.",
          "zh-Hant": "新功能：在靈魂之井，Alt + B 可辨識水井之心。它會顯示每個選項的範圍與數值所在位置，按一下即可開啟完整詞綴清單。釘選視窗即可在遊玩時保留。"
        },
        {
          "en": "Good to know: Heart of the Well and the empty slots of Wealth were tested on screenshots, not in the game yet. Tell us if something is misread. Alt + B can't read a game in Russian, Korean or Traditional Chinese.",
          "fr": "À savoir : Le Cœur du Puits et les emplacements vides de la Richesse ont été testés sur des captures d'écran, pas encore en jeu. Dites-nous si quelque chose est mal lu. Alt + B ne lit pas un jeu en russe, en coréen ou en chinois traditionnel.",
          "es": "Tenga en cuenta: Corazón del pozo y los huecos vacíos de Riqueza se han probado con capturas de pantalla, todavía no en el juego. Avísenos si algo se lee mal. Alt + B no puede leer un juego en ruso, coreano o chino tradicional.",
          "ru": "Важно: «Сердце Колодца» и пустые ячейки в «Богатстве» проверены на снимках экрана, но пока не в самой игре. Сообщите нам, если что-то прочитано неверно. Alt + B не читает игру на русском, корейском и традиционном китайском.",
          "ko": "알아 두세요: 우물의 심장과 재산의 빈 칸은 스크린샷으로만 시험했고 아직 게임에서는 시험하지 않았습니다. 잘못 읽은 것이 있으면 알려 주세요. Alt + B는 러시아어, 한국어, 중국어 번체로 된 게임을 읽지 못합니다.",
          "zh-Hant": "請注意：水井之心與財富的空欄位僅以螢幕截圖測試過，尚未在遊戲中測試。如有誤讀，請告訴我們。Alt + B 無法讀取俄文、韓文或繁體中文的遊戲。"
        },
        {
          "en": "Fixed: price check of jewels, charms and flasks. Some of their modifiers were searched with another item's filter and found nothing, or were said to be missing from the trade site.",
          "fr": "Corrigé : le prix des joyaux, des charmes et des flacons. Certains de leurs modificateurs étaient cherchés avec le filtre d'un autre objet et ne trouvaient rien, ou étaient dits absents du site d'échange.",
          "es": "Corregido: la consulta de precio de joyas, viales y frascos. Algunos de sus modificadores se buscaban con el filtro de otro objeto y no encontraban nada, o se decía que no existían en el sitio de comercio.",
          "ru": "Исправлено: проверка цены самоцветов, оберегов и флаконов. Некоторые их свойства искались по фильтру другого предмета и ничего не находили или назывались отсутствующими на торговом сайте.",
          "ko": "수정: 주얼, 호신부, 플라스크의 가격 확인. 일부 속성이 다른 아이템의 필터로 검색되어 결과가 없거나, 거래소에 없는 속성이라고 표시되었습니다.",
          "zh-Hant": "已修正：珠寶、護符與藥劑的查價。部分詞綴會用其他物品的篩選條件搜尋而找不到結果，或被說成交易網站上沒有。"
        },
        {
          "en": "Fixed: two quick changes to your map or item profiles no longer undo each other. After a change of league, prices of the old league no longer stay on screen.",
          "fr": "Corrigé : deux changements rapprochés dans vos profils de map ou d'objet ne s'annulent plus. Après un changement de ligue, les prix de l'ancienne ligue ne restent plus affichés.",
          "es": "Corregido: dos cambios seguidos en sus perfiles de mapa u objeto ya no se anulan entre sí. Tras cambiar de liga, los precios de la liga anterior ya no se quedan en pantalla.",
          "ru": "Исправлено: два быстрых изменения в профилях карт или предметов больше не отменяют друг друга. После смены лиги цены старой лиги больше не остаются на экране.",
          "ko": "수정: 지도나 아이템 프로필을 연달아 바꿔도 서로 되돌리지 않습니다. 리그를 바꾼 뒤 이전 리그의 가격이 화면에 남지 않습니다.",
          "zh-Hant": "已修正：連續兩次變更地圖或物品設定檔不會再互相覆蓋。更換聯盟後，舊聯盟的價格不會再留在畫面上。"
        },
        {
          "en": "Fixed: Notepad and the notes on screen no longer undo each other's changes. A text you are still writing is found again after closing the window.",
          "fr": "Corrigé : le Bloc-notes et les notes à l'écran n'annulent plus leurs changements respectifs. Un texte en cours d'écriture est retrouvé après la fermeture de la fenêtre.",
          "es": "Corregido: el Bloc de notas y las notas en pantalla ya no anulan los cambios del otro. Un texto que aún está escribiendo se recupera tras cerrar la ventana.",
          "ru": "Исправлено: блокнот и заметки на экране больше не отменяют изменения друг друга. Недописанный текст сохраняется после закрытия окна.",
          "ko": "수정: 메모장과 화면의 메모가 서로의 변경을 되돌리지 않습니다. 작성 중이던 텍스트는 창을 닫았다 열어도 남아 있습니다.",
          "zh-Hant": "已修正：記事本與畫面上的筆記不會再互相覆蓋變更。關閉視窗後，尚未寫完的文字仍會保留。"
        },
        {
          "en": "Fixed: in Wealth, an empty slot counts as 0 instead of “unreadable”, and the summary names what isn't counted. If LazyPoe2 isn't sure, the slot stays unreadable.",
          "fr": "Corrigé : dans la Richesse, un emplacement vide compte pour 0 au lieu d'« illisible », et le résumé nomme ce qui n'est pas compté. Si LazyPoe2 n'est pas sûr, l'emplacement reste illisible.",
          "es": "Corregido: en Riqueza, un hueco vacío cuenta como 0 en lugar de «ilegible», y el resumen nombra lo que no se cuenta. Si LazyPoe2 no está seguro, el hueco sigue como ilegible.",
          "ru": "Исправлено: в «Богатстве» пустая ячейка считается за 0, а не как непрочитанная, и сводка называет то, что не учтено. Если LazyPoe2 не уверен, ячейка остаётся непрочитанной.",
          "ko": "수정: 재산에서 빈 칸은 ‘읽을 수 없음’이 아니라 0으로 계산되고, 요약에 계산되지 않은 항목의 이름이 나옵니다. 확실하지 않으면 그 칸은 읽을 수 없음으로 남습니다.",
          "zh-Hant": "已修正：在財富中，空欄位計為 0，而不是「無法讀取」，摘要也會列出未計入的項目。若 LazyPoe2 無法確定，該欄位仍顯示為無法讀取。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.54",
  "kind": "fixes",
  "title": {
    "en": "No more cut windows with a larger Windows text size, and a steadier trade-site login",
    "fr": "Plus de fenêtres coupées quand le texte de Windows est agrandi, et une connexion au site d'échange plus stable",
    "es": "Se acabaron las ventanas cortadas con el texto de Windows ampliado, y una sesión del sitio de comercio más estable",
    "ru": "Окна больше не обрезаются при увеличенном тексте Windows, а вход на торговый сайт стал устойчивее",
    "ko": "Windows 텍스트를 키워도 창이 잘리지 않고, 거래소 로그인이 더 안정적입니다",
    "zh-Hant": "放大 Windows 文字時視窗不再被截斷，交易網站登入也更穩定"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Fixed: the overlay was cut on the right and at the bottom, “Search prices” out of sight, when Windows' text size (Settings → Accessibility → Text size) is above 100%. All the windows now follow it. There is nothing to change in Windows.",
          "fr": "Corrigé : l'overlay était coupé à droite et en bas, « Chercher les prix » hors de vue, quand la taille du texte de Windows (Paramètres → Accessibilité → Taille du texte) dépasse 100 %. Toutes les fenêtres la suivent désormais. Il n'y a rien à changer dans Windows.",
          "es": "Corregido: el overlay se cortaba por la derecha y por abajo, con «Buscar precios» fuera de la vista, cuando el tamaño del texto de Windows (Configuración → Accesibilidad → Tamaño del texto) supera el 100 %. Ahora todas las ventanas lo siguen. No hay que cambiar nada en Windows.",
          "ru": "Исправлено: оверлей обрезался справа и снизу, и «Найти цены» не было видно, если размер текста Windows (Параметры → Специальные возможности → Размер текста) больше 100%. Теперь все окна ему следуют. В Windows ничего менять не нужно.",
          "ko": "수정: Windows 텍스트 크기(설정 → 접근성 → 텍스트 크기)가 100%보다 크면 오버레이의 오른쪽과 아래쪽이 잘려 ‘가격 검색’이 보이지 않았습니다. 이제 모든 창이 이 설정을 따릅니다. Windows에서 바꿀 것은 없습니다.",
          "zh-Hant": "已修正：當 Windows 文字大小（設定 → 協助工具 → 文字大小）超過 100% 時，疊加視窗的右側和底部會被截斷，看不到「搜尋價格」。現在所有視窗都會跟隨此設定。不需要在 Windows 中變更任何設定。"
        },
        {
          "en": "Fixed: with that setting, each resize also made the overlay's saved text smaller. If yours is still too small, enlarge the overlay once from its edges.",
          "fr": "Corrigé : avec ce réglage, chaque redimensionnement réduisait aussi le texte enregistré de l'overlay. Si le vôtre est encore trop petit, agrandissez l'overlay une fois par ses bords.",
          "es": "Corregido: con ese ajuste, cada cambio de tamaño también reducía el texto guardado del overlay. Si el suyo sigue siendo demasiado pequeño, agrande el overlay una vez desde sus bordes.",
          "ru": "Исправлено: при этой настройке каждое изменение размера ещё и уменьшало сохранённый текст оверлея. Если он у вас всё ещё слишком мелкий, один раз растяните оверлей за края.",
          "ko": "수정: 이 설정에서는 크기를 조절할 때마다 저장된 오버레이 텍스트도 작아졌습니다. 아직 너무 작다면 가장자리를 끌어 오버레이를 한 번 키우세요.",
          "zh-Hant": "已修正：使用該設定時，每次調整大小都會讓疊加視窗儲存的文字變小。如果您的文字仍然太小，請從邊緣將疊加視窗放大一次。"
        },
        {
          "en": "Price check: when the overlay is taller than the game, its search buttons stay in sight at the bottom.",
          "fr": "Recherche de prix : quand l'overlay est plus haut que le jeu, ses boutons de recherche restent visibles en bas.",
          "es": "Consulta de precio: cuando el overlay es más alto que el juego, sus botones de búsqueda siguen a la vista abajo.",
          "ru": "Проверка цены: если оверлей выше окна игры, кнопки поиска остаются видны внизу.",
          "ko": "가격 확인: 오버레이가 게임보다 높아도 검색 버튼이 아래쪽에 계속 보입니다.",
          "zh-Hant": "查價：當疊加視窗比遊戲高時，搜尋按鈕會保持顯示在底部。"
        },
        {
          "en": "Trade-site login: LazyPoe2 no longer gives it up after a single bad answer. It waits for several signs, keeps your login saved, and tries it again with a few of your later searches. A button tries it at once.",
          "fr": "Connexion au site d'échange : LazyPoe2 ne l'abandonne plus après une seule mauvaise réponse. Il attend plusieurs signes, garde votre connexion enregistrée et la réessaie avec quelques-unes de vos recherches suivantes. Un bouton la réessaie tout de suite.",
          "es": "Sesión del sitio de comercio: LazyPoe2 ya no la abandona tras una sola respuesta mala. Espera varias señales, conserva su sesión guardada y vuelve a probarla con algunas de sus búsquedas posteriores. Un botón la prueba al momento.",
          "ru": "Вход на торговый сайт: LazyPoe2 больше не отказывается от него после одного неудачного ответа. Он ждёт нескольких признаков, хранит ваш вход и пробует его снова с несколькими из следующих поисков. Кнопка пробует его сразу.",
          "ko": "거래소 로그인: LazyPoe2는 이제 나쁜 응답 한 번으로 로그인을 포기하지 않습니다. 여러 신호를 기다리고, 로그인을 저장해 두며, 이후의 검색 몇 번에서 다시 시도합니다. 버튼을 누르면 바로 시도합니다.",
          "zh-Hant": "交易網站登入：LazyPoe2 不再因為一次不良回應就放棄。它會等待多個跡象，保留您儲存的登入，並用您之後的幾次搜尋再試。按一下按鈕可立即再試。"
        },
        {
          "en": "What this can't do: a session the site has ended stays ended, for example after you log out of pathofexile.com. A new POESESSID then has to be saved in Options → Price check.",
          "fr": "Ce que cela ne peut pas faire : une session à laquelle le site a mis fin le reste, par exemple après une déconnexion de pathofexile.com. Il faut alors enregistrer un nouveau POESESSID dans Options → Prix.",
          "es": "Lo que esto no puede hacer: una sesión que el sitio ha terminado sigue terminada, por ejemplo tras cerrar la sesión en pathofexile.com. Entonces hay que guardar un POESESSID nuevo en Opciones → Consulta de precio.",
          "ru": "Чего это не может: сеанс, завершённый сайтом, не восстановится, например после выхода из аккаунта на pathofexile.com. Тогда нужно сохранить новый POESESSID в «Настройки → Проверка цены».",
          "ko": "할 수 없는 것: pathofexile.com에서 로그아웃한 경우처럼 사이트가 끝낸 세션은 되살릴 수 없습니다. 그때는 옵션 → 가격 확인에서 새 POESESSID를 저장해야 합니다.",
          "zh-Hant": "無法做到的事：網站已結束的工作階段無法恢復，例如在您登出 pathofexile.com 之後。此時必須在「選項 → 查價」儲存新的 POESESSID。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.53",
  "kind": "features",
  "title": {
    "en": "Guided crafting recipes, and prices for Lineage Support Gems",
    "fr": "Des recettes d'artisanat guidées, et le prix des gemmes de soutien de lignée",
    "es": "Recetas de fabricación guiadas y precios de las gemas de asistencia de linaje",
    "ru": "Рецепты крафта с подсказками и цены династических камней поддержки",
    "ko": "안내 제작법과 혈통 보조 젬 가격",
    "zh-Hant": "引導式製作配方，以及血脈輔助寶石的價格"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New, experimental: three guided recipes in Advanced Crafting, for a ring, a helmet with Energy Shield only, and a body armour with Armour only or Evasion only. Tick the modifiers you accept: LazyPoe2 reads the item, even one already begun, and says the next step, why, and what to do if it fails.",
          "fr": "Nouveau, expérimental : trois recettes guidées dans l'Artisanat avancé, pour une bague, un casque avec bouclier d'énergie seulement, et une armure de torse avec armure seulement ou évasion seulement. Cochez les modificateurs que vous acceptez : LazyPoe2 lit l'objet, même déjà commencé, et dit l'étape suivante, pourquoi, et quoi faire en cas d'échec.",
          "es": "Nuevo, experimental: tres recetas guiadas en Fabricación avanzada, para un anillo, un casco solo con escudo de energía y una armadura corporal solo con armadura o solo con evasión. Marque los modificadores que acepta: LazyPoe2 lee el objeto, incluso uno ya empezado, y dice el paso siguiente, por qué, y qué hacer si falla.",
          "ru": "Новое, экспериментально: три рецепта с подсказками в расширенном крафте — для кольца, шлема только с энергетическим щитом и нательного доспеха только с бронёй или только с уклонением. Отметьте устраивающие вас свойства: LazyPoe2 читает предмет, даже уже начатый, и говорит следующий шаг, почему он нужен и что делать при неудаче.",
          "ko": "새 기능, 실험적: 고급 제작에 안내 제작법 세 가지가 생겼습니다. 반지, 에너지 보호막만 있는 투구, 방어도만 있거나 회피만 있는 갑옷용입니다. 허용할 속성을 선택하면 LazyPoe2가 이미 제작을 시작한 아이템도 읽고 다음 단계, 이유, 실패했을 때 할 일을 알려 줍니다.",
          "zh-Hant": "新功能（實驗性）：進階製作新增三個引導配方，適用於戒指、只有能量護盾的頭盔，以及只有護甲或只有閃避的胸甲。勾選您接受的詞綴：LazyPoe2 會讀取物品（即使已經開始製作），告訴您下一步、原因，以及失敗時該怎麼做。"
        },
        {
          "en": "These recipes are adapted from a Reddit post by a player of the community. No result is promised, what isn't confirmed says so, and nothing is done in the game.",
          "fr": "Ces recettes sont adaptées d'un post Reddit d'un joueur de la communauté. Aucun résultat n'est promis, ce qui n'est pas confirmé est signalé, et rien n'est fait dans le jeu.",
          "es": "Estas recetas están adaptadas de una publicación de Reddit de un jugador de la comunidad. No se promete ningún resultado, lo que no está confirmado se indica y no se hace nada en el juego.",
          "ru": "Рецепты составлены по мотивам поста одного из игроков сообщества на Reddit. Результат не обещан, о неподтверждённом сказано прямо, и в игре ничего не делается.",
          "ko": "이 제작법은 커뮤니티의 한 플레이어가 Reddit에 올린 글을 바탕으로 했습니다. 결과를 보장하지 않고, 확인되지 않은 것은 그렇다고 표시하며, 게임에서는 아무것도 하지 않습니다.",
          "zh-Hant": "這些配方改編自社群中一位玩家的 Reddit 貼文。不保證任何結果，尚未確認的內容會註明，且不會在遊戲中執行任何操作。"
        },
        {
          "en": "Method 1 can't be filled wrong any more: its lists grey out what can't go with the rest of your goal, and say why.",
          "fr": "La méthode 1 ne peut plus être mal remplie : ses listes grisent ce qui ne va pas avec le reste de votre objectif, et disent pourquoi.",
          "es": "El método 1 ya no se puede rellenar mal: sus listas muestran en gris lo que no es compatible con el resto de su objetivo, y dicen por qué.",
          "ru": "Метод 1 больше нельзя заполнить неправильно: в списках серым показано то, что не сочетается с остальной целью, и сказано почему.",
          "ko": "이제 방법 1을 잘못 채울 수 없습니다. 목록에서 나머지 목표와 함께할 수 없는 것은 회색으로 표시되고 이유가 나옵니다.",
          "zh-Hant": "方法 1 不會再填錯：清單會將無法與其餘目標並存的詞綴顯示為灰色，並說明原因。"
        },
        {
          "en": "Fixed: the price check shows the poe.ninja price of Lineage Support Gems, even when the trade site finds nothing: they are traded at the game's Currency Exchange, which it doesn't list.",
          "fr": "Corrigé : la recherche de prix affiche le prix poe.ninja des gemmes de soutien de lignée, même quand le site d'échange ne trouve rien : elles s'échangent à la bourse du jeu (Currency Exchange), qu'il ne liste pas.",
          "es": "Corregido: la consulta de precio muestra el precio de poe.ninja de las gemas de asistencia de linaje, aunque el sitio de comercio no encuentre nada: se intercambian en el mercado del juego (Currency Exchange), que ese sitio no muestra.",
          "ru": "Исправлено: проверка цены показывает цену poe.ninja для династических камней поддержки, даже если торговый сайт ничего не находит: ими торгуют на игровой бирже (Currency Exchange), которой на нём нет.",
          "ko": "수정: 거래소에서 아무것도 찾지 못해도 가격 확인에 혈통 보조 젬의 poe.ninja 가격이 표시됩니다. 이 젬은 거래소 사이트에 나오지 않는 게임 내 화폐 거래소(Currency Exchange)에서 거래됩니다.",
          "zh-Hant": "已修正：即使交易網站找不到任何結果，查價也會顯示血脈輔助寶石的 poe.ninja 價格：它們在遊戲內的通貨交易所（Currency Exchange）交易，該網站不會列出。"
        },
        {
          "en": "Fixed: skill and support gems copied from the game in French or Spanish are recognised in the price check.",
          "fr": "Corrigé : les gemmes d'aptitude et de soutien copiées depuis le jeu en français ou en espagnol sont reconnues par la recherche de prix.",
          "es": "Corregido: la consulta de precio reconoce las gemas de habilidad y de asistencia copiadas del juego en francés o en español.",
          "ru": "Исправлено: проверка цены распознаёт камни умений и поддержки, скопированные из игры на французском или испанском.",
          "ko": "수정: 프랑스어나 스페인어 게임에서 복사한 스킬 젬과 보조 젬을 가격 확인이 인식합니다.",
          "zh-Hant": "已修正：查價現在能辨識從法文或西班牙文遊戲複製的技能寶石與輔助寶石。"
        },
        {
          "en": "Fixed: Method 1 recognises the modifiers Essences give, and no longer refuses the few modifiers that also have a Desecrated version.",
          "fr": "Corrigé : la méthode 1 reconnaît les modificateurs donnés par les Essences, et ne refuse plus les quelques modificateurs qui ont aussi une version profanée.",
          "es": "Corregido: el método 1 reconoce los modificadores que dan las Esencias y ya no rechaza los pocos modificadores que también tienen una versión profanada.",
          "ru": "Исправлено: метод 1 распознаёт свойства от сущностей и больше не отклоняет те немногие свойства, у которых есть и очернённая версия.",
          "ko": "수정: 방법 1이 에센스로 얻은 속성을 인식하며, 훼손 버전도 있는 몇몇 속성을 더 이상 거부하지 않습니다.",
          "zh-Hant": "已修正：方法 1 能辨識精髓給予的詞綴，且不再拒絕少數同時擁有褻瀆版本的詞綴。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.52",
  "kind": "fixes",
  "title": {
    "en": "Uniques: Affinities and other random lines can be searched",
    "fr": "Uniques : les Affinités et autres lignes tirées au hasard peuvent être cherchées",
    "es": "Únicos: ya se pueden buscar las Afinidades y otras líneas al azar",
    "ru": "Уникальные предметы: поиск по Affinity и другим случайным строкам",
    "ko": "고유 아이템: 친화력 등 무작위로 정해지는 줄 검색 가능",
    "zh-Hant": "傳奇物品：親和與其他隨機選項的詞綴可以搜尋了"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Fixed: the price check now knows the “Grants … Affinity” lines of Pale Sovereign's Demand. They are ticked at first and searched the way the trade site expects: all 97 Affinities it lists, alone or together.",
          "fr": "Corrigé : la recherche de prix reconnaît maintenant les lignes « Grants … Affinity » du Pale Sovereign's Demand. Elles sont cochées au départ et cherchées comme le site d’échange l’attend : les 97 Affinités de sa liste, seules ou ensemble.",
          "es": "Corregido: la consulta de precio ya reconoce las líneas «Grants … Affinity» de Pale Sovereign's Demand. Están marcadas al inicio y se buscan como lo espera el sitio de comercio: las 97 Afinidades de su lista, solas o juntas.",
          "ru": "Исправлено: проверка цены теперь распознаёт строки «Дарует … Affinity» на Pale Sovereign's Demand. Они отмечены сразу, и поиск отправляется в том виде, которого ждёт сайт торговли: все 97 Affinity из его списка, по одной или вместе.",
          "ko": "수정: 이제 가격 확인이 Pale Sovereign's Demand의 “… 친화력 부여” 줄을 인식합니다. 처음부터 선택되며 거래소가 요구하는 형식으로 검색합니다. 거래소 목록에 있는 친화력 97개 모두, 하나만 또는 함께 검색할 수 있습니다.",
          "zh-Hant": "已修正：查價現在能辨識 Pale Sovereign's Demand 的「賦予…親和」詞綴。它們會預先勾選，並以交易網站要求的格式搜尋：網站列出的 97 種親和全部支援，單獨或一起搜尋皆可。"
        },
        {
          "en": "The same goes for the other lines drawn from a list: keystones, “Passives in Radius of …”, “Legacy of …”, ring sizes and “Allocates …”. The value of “+# to Level of all … Skills” is searched too.",
          "fr": "Même correction pour les autres lignes tirées d’une liste : keystones, « Passives in Radius of … », « Legacy of … », tailles d’anneau et « Allocates … ». La valeur de « +# to Level of all … Skills » est cherchée aussi.",
          "es": "Lo mismo vale para las demás líneas sacadas de una lista: keystones, «Passives in Radius of …», «Legacy of …», tamaños de anillo y «Allocates …». También se busca el valor de «+# to Level of all … Skills».",
          "ru": "То же касается других строк, выбираемых из списка: ключевые умения (keystones), «Passives in Radius of …», «Legacy of …», размеры кольца и «Allocates …». Значение «+# to Level of all … Skills» тоже учитывается в поиске.",
          "ko": "목록에서 정해지는 다른 줄도 마찬가지입니다: 키스톤, “Passives in Radius of …”, “Legacy of …”, 고리 크기, “Allocates …”. “+# to Level of all … Skills”의 수치도 함께 검색합니다.",
          "zh-Hant": "其他從清單中抽出的詞綴也一併修正：核心天賦（keystones）、「Passives in Radius of …」、「Legacy of …」、環的大小以及「Allocates …」。「+# to Level of all … Skills」的數值現在也會納入搜尋。"
        },
        {
          "en": "The mod check, the comparisons and Advanced Trading read these lines too.",
          "fr": "L’analyse des mods, les comparaisons et l’Échange avancé lisent aussi ces lignes.",
          "es": "La revisión de mods, las comparaciones y el Comercio avanzado también leen estas líneas.",
          "ru": "Проверка свойств, сравнения и расширенная торговля тоже распознают эти строки.",
          "ko": "속성 확인, 비교, 고급 거래에서도 이 줄들을 인식합니다.",
          "zh-Hant": "詞綴檢查、比較與進階交易也能辨識這些詞綴。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.51",
  "kind": "features",
  "title": {
    "en": "Price check of exceptional crafting bases",
    "fr": "Le prix des bases d’artisanat exceptionnelles",
    "es": "Precio de las bases de fabricación excepcionales",
    "ru": "Цена исключительных основ для крафта",
    "ko": "특출난 제작용 베이스의 가격 확인",
    "zh-Hant": "卓越製作基底的查價"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Price check of a normal or magic item you can still craft: its item level is now ticked at first, with the item’s own level as the minimum. This goes for weapons, armour, jewellery, quivers, flasks, charms and relics.",
          "fr": "Prix d’un objet normal ou magique que vous pouvez encore fabriquer : son niveau d’objet est maintenant coché au départ, avec celui de l’objet comme minimum. Cela vaut pour les armes, armures, bijoux, carquois, flacons, charmes et reliques.",
          "es": "Consulta de precio de un objeto normal o mágico que todavía puede fabricar: su nivel de objeto ahora está marcado al inicio, con el del propio objeto como mínimo. Se aplica a armas, armaduras, joyas, carcajes, frascos, viales y reliquias.",
          "ru": "Проверка цены обычного или волшебного предмета, который ещё можно крафтить: уровень предмета теперь отмечен сразу, а минимум равен уровню самого предмета. Это касается оружия, брони, бижутерии, колчанов, флаконов, оберегов и реликвий.",
          "ko": "아직 제작할 수 있는 일반 또는 마법 아이템의 가격 확인: 이제 아이템 레벨이 처음부터 선택되며, 그 아이템의 레벨이 최솟값이 됩니다. 무기, 방어구, 장신구, 화살통, 플라스크, 호신부, 유물에 적용됩니다.",
          "zh-Hant": "查詢仍可製作的普通或魔法物品價格時，現在會預先勾選物品等級，並以該物品自身的等級為下限。適用於武器、護甲、飾品、箭袋、藥劑、護符與聖物。"
        },
        {
          "en": "An exceptional base (quality above the usual maximum, or more sockets than its type usually has) has that ticked too, and is marked “exceptional”. Rare, unique, corrupted, mirrored and sanctified items only get the mark.",
          "fr": "Une base exceptionnelle (qualité au-dessus du maximum habituel, ou plus de châsses que d’habitude pour son type) a aussi ce filtre coché, avec la mention « exceptionnel ». Les objets rares, uniques, corrompus, reflétés et sanctifiés ont seulement la mention.",
          "es": "Una base excepcional (calidad por encima del máximo habitual, o más engarces de los que suele tener su tipo) también tiene ese filtro marcado, con la indicación «excepcional». Los objetos raros, únicos, corruptos, reflejados y santificados solo llevan la indicación.",
          "ru": "У исключительной основы (качество выше обычного максимума или больше гнёзд, чем обычно у этого типа) этот фильтр тоже отмечен, и рядом стоит пометка «исключительное». У редких, уникальных, осквернённых, отражённых и освящённых предметов есть только пометка.",
          "ko": "특출난 베이스(퀄리티가 일반적인 최대치보다 높거나 홈이 그 유형의 보통 개수보다 많은 아이템)는 해당 필터도 선택되고 \"특출남\" 표시가 붙습니다. 희귀, 고유, 타락, 복제, 축성 아이템에는 표시만 붙습니다.",
          "zh-Hant": "卓越基底（品質高於一般上限，或插槽多於此類物品的一般數量）也會勾選該項篩選，並標示「卓越」。稀有、傳奇、已汙染、已複製與聖化物品只會顯示標示。"
        },
        {
          "en": "When nothing is listed, the price check shows the filters it searched with and suggests unticking or lowering one. It doesn’t send another search by itself.",
          "fr": "Quand il n’y a aucune annonce, la recherche de prix affiche les filtres utilisés et conseille d’en décocher ou d’en baisser un. Elle n’envoie pas d’autre recherche d’elle-même.",
          "es": "Cuando no hay ningún anuncio, la consulta de precio muestra los filtros que usó y aconseja desmarcar o bajar uno. No envía otra búsqueda por su cuenta.",
          "ru": "Когда предложений нет, проверка цены показывает использованные фильтры и советует снять или уменьшить один из них. Сама она другой поиск не отправляет.",
          "ko": "매물이 없으면 가격 확인에 사용한 필터를 보여 주고, 하나를 선택 해제하거나 낮추도록 안내합니다. 스스로 다른 검색을 보내지는 않습니다.",
          "zh-Hant": "沒有任何刊登時，查價會顯示所用的篩選條件，並建議取消勾選或調低其中一項。它不會自行再送出搜尋。"
        },
        {
          "en": "Thank you to the player from the community who suggested it!",
          "fr": "Merci au membre de la communauté qui en a eu l’idée !",
          "es": "¡Gracias a la persona de la comunidad que lo sugirió!",
          "ru": "Спасибо игроку из сообщества, который это предложил!",
          "ko": "이 아이디어를 제안해 주신 커뮤니티 플레이어분께 감사드립니다!",
          "zh-Hant": "感謝社群中提出這個構想的玩家！"
        }
      ]
    }
  ]
},
{
  "version": "0.3.50",
  "kind": "features",
  "title": {
    "en": "Your own chat commands and messages, on a key",
    "fr": "Vos commandes et messages de chat, sur une touche",
    "es": "Sus comandos y mensajes de chat, en una tecla",
    "ru": "Ваши команды и сообщения чата на клавише",
    "ko": "키 하나로 보내는 내 채팅 명령과 메시지",
    "zh-Hant": "以按鍵傳送您自己的聊天指令與訊息"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Options → Chat commands: add your own commands, such as /kills, and messages, such as thanks, up to 20 in all. Each has a main and an alternate key (mouse buttons too) and its own switch. There is none until you add one.",
          "fr": "Options → Commandes de chat : ajoutez vos propres commandes, comme /kills, et messages, comme merci, 20 au maximum en tout. Chacun a une touche principale et une autre au choix (boutons de souris compris) et sa propre case. Il n’y en a aucun tant que vous n’en ajoutez pas.",
          "es": "Opciones → Comandos de chat: agregue sus propios comandos, como /kills, y mensajes, como gracias, hasta 20 en total. Cada uno tiene una tecla principal y otra alternativa (también botones del ratón) y su propia casilla. No hay ninguno hasta que agregue uno.",
          "ru": "Настройки → Команды чата: добавляйте свои команды, например /kills, и сообщения, например «спасибо», всего до 20. У каждой записи есть основная и дополнительная клавиша (или кнопка мыши) и свой переключатель. Пока вы ничего не добавите, список пуст.",
          "ko": "옵션 → 채팅 명령: /kills 같은 명령과 감사합니다 같은 메시지를 모두 합쳐 20개까지 직접 추가할 수 있습니다. 각각 기본 키와 보조 키(마우스 버튼 포함), 그리고 스위치가 있습니다. 추가하기 전에는 아무것도 없습니다.",
          "zh-Hant": "選項 → 聊天指令：可新增您自己的指令（例如 /kills）與訊息（例如謝謝），合計最多 20 個。每個都有主要與替代按鍵（滑鼠按鈕亦可）以及自己的開關。在您新增之前不會有任何項目。"
        },
        {
          "en": "⚠ A message goes to the channel open in the game’s chat, and everyone there may read it. To choose the channel, start it with % (party), & (guild), # (global), $ (trade) or @ and a character’s name (whisper).",
          "fr": "⚠ Un message part dans le canal ouvert dans le chat du jeu, et tout le monde peut peut-être l’y lire. Pour choisir le canal, commencez par % (groupe), & (guilde), # (global), $ (échange) ou @ et le nom d’un personnage (message privé).",
          "es": "⚠ Un mensaje va al canal abierto en el chat del juego, y quizá todos puedan leerlo ahí. Para elegir el canal, empiécelo con % (grupo), & (gremio), # (global), $ (comercio) o @ y el nombre de un personaje (susurro).",
          "ru": "⚠ Сообщение уходит в канал, открытый в чате игры, и там его, возможно, прочитают все. Чтобы выбрать канал, начните его с % (группа), & (гильдия), # (глобальный), $ (торговый) или с @ и имени персонажа (личное сообщение).",
          "ko": "⚠ 메시지는 게임 채팅에 열려 있는 채널로 전송되며, 그곳의 모든 사람이 읽을 수도 있습니다. 채널을 고르려면 %(파티), &(길드), #(전체), $(거래) 또는 @와 캐릭터 이름(귓속말)으로 시작하세요.",
          "zh-Hant": "⚠ 訊息會傳送到遊戲聊天中目前開啟的頻道，該處所有人都可能看到。若要選擇頻道，請以 %（隊伍）、&（公會）、#（全域）、$（交易）開頭，或以 @ 加角色名稱傳送密語。"
        },
        {
          "en": "One press sends one command or message, once, and only while the game is in front. They are exported with your settings; imported ones arrive turned off, so that you can read them first.",
          "fr": "Un appui envoie une seule commande ou un seul message, une seule fois, et seulement quand le jeu est au premier plan. Ils sont exportés avec vos réglages ; importés, ils arrivent désactivés, pour que vous puissiez les lire d’abord.",
          "es": "Una pulsación envía un solo comando o mensaje, una sola vez, y solo mientras el juego está en primer plano. Se exportan con sus ajustes; los importados llegan desactivados, para que pueda leerlos antes.",
          "ru": "Одно нажатие отправляет одну команду или одно сообщение, один раз и только пока игра на переднем плане. Они экспортируются вместе с настройками; импортированные выключены, чтобы вы сначала могли их прочитать.",
          "ko": "한 번 누르면 게임이 앞에 있을 때만 명령이나 메시지 하나를 한 번 보냅니다. 설정과 함께 내보내지며, 가져온 것은 먼저 읽어 볼 수 있도록 꺼진 상태로 들어옵니다.",
          "zh-Hant": "按一次只傳送一個指令或一則訊息，且只傳送一次，並僅在遊戲位於前景時。它們會隨設定一起匯出；匯入的項目為關閉狀態，方便您先行閱讀。"
        },
        {
          "en": "Fixed: Enter and Ctrl + V can no longer be chosen for a chat command, /hideout included. LazyPoe2 presses them itself to send it, and the command would have started again.",
          "fr": "Corrigé : Entrée et Ctrl + V ne peuvent plus être choisies pour une commande de chat, /hideout compris. LazyPoe2 appuie lui-même dessus pour l’envoyer, et la commande se serait relancée.",
          "es": "Corregido: Intro y Ctrl + V ya no se pueden elegir para un comando de chat, incluido /hideout. El propio LazyPoe2 las pulsa para enviarlo, y el comando se habría vuelto a lanzar.",
          "ru": "Исправлено: Enter и Ctrl + V больше нельзя выбрать для команды чата, в том числе для /hideout. LazyPoe2 сам нажимает их при отправке, и команда запустилась бы снова.",
          "ko": "수정: Enter와 Ctrl + V는 /hideout을 포함한 채팅 명령에 더 이상 지정할 수 없습니다. LazyPoe2가 전송할 때 직접 누르는 키라서 명령이 다시 실행될 수 있었습니다.",
          "zh-Hant": "修正：Enter 與 Ctrl + V 不能再用於聊天指令，包括 /hideout。LazyPoe2 傳送時會自行按下它們，否則指令會再次啟動。"
        },
        {
          "en": "Fixed: “Press a key…” can be read in the Slate and gold theme.",
          "fr": "Corrigé : « Appuyez sur une touche… » est lisible dans le thème Ardoise et or.",
          "es": "Corregido: «Pulse una tecla…» se lee bien en el tema Pizarra y oro.",
          "ru": "Исправлено: надпись «Нажмите клавишу…» теперь читается в теме «Сланец и золото».",
          "ko": "수정: 슬레이트와 금 테마에서 \"키를 누르세요…\"가 잘 보입니다.",
          "zh-Hant": "修正：在「石板與金」主題中，「請按下按鍵…」現在清晰可讀。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.49",
  "kind": "features",
  "title": {
    "en": "What an unidentified unique can be, and listings sorted by a stat",
    "fr": "Ce qu’un unique non identifié peut être, et les annonces triées par stat",
    "es": "Qué puede ser un único sin identificar, y anuncios ordenados por estadística",
    "ru": "Каким может быть неопознанный уникальный предмет и сортировка предложений по свойству",
    "ko": "미확인 고유 아이템의 정체 후보와 속성별 매물 정렬",
    "zh-Hant": "未鑑定傳奇物品可能是什麼，以及依數值排序刊登"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Price check of an unidentified unique: it now lists the uniques the trade site has on its base, each with a Price button that searches identified copies of it. Nothing is searched until you click. LazyPoe2 can’t tell which one yours is, nor how likely each one is, and the list may be incomplete.",
          "fr": "Prix d’un unique non identifié : les uniques que le site d’échange a sur sa base sont maintenant listés, chacun avec un bouton Prix qui en cherche des exemplaires identifiés. Rien n’est cherché avant votre clic. LazyPoe2 ne peut pas dire lequel est le vôtre, ni quelles sont les chances de chacun, et la liste peut être incomplète.",
          "es": "Consulta de precio de un único sin identificar: ahora muestra los únicos que el sitio de comercio tiene para su base, cada uno con un botón Precio que busca copias identificadas. No se busca nada hasta que haga clic. LazyPoe2 no puede saber cuál es el suyo ni qué probabilidad tiene cada uno, y la lista puede estar incompleta.",
          "ru": "Проверка цены неопознанного уникального предмета: теперь показаны уникальные предметы с его базой, известные торговому сайту, и у каждого есть кнопка «Цена», которая ищет его опознанные экземпляры. До щелчка ничего не ищется. LazyPoe2 не может определить, какой из них ваш и насколько вероятен каждый, а список может быть неполным.",
          "ko": "미확인 고유 아이템의 가격 확인: 이제 거래소에 있는 해당 베이스의 고유 아이템 목록이 표시되며, 각각의 가격 버튼으로 식별된 매물을 검색할 수 있습니다. 클릭하기 전에는 아무것도 검색하지 않습니다. LazyPoe2는 내 아이템이 어느 것인지, 각각의 확률이 얼마인지 알 수 없으며, 목록이 완전하지 않을 수 있습니다.",
          "zh-Hant": "查詢未鑑定傳奇物品的價格：現在會列出交易網站在其基底上的傳奇物品，每件都有「價格」按鈕，可搜尋其已鑑定的刊登。點擊之前不會進行任何搜尋。LazyPoe2 無法得知您的是哪一件，也不知道各自的機率，且清單可能不完整。"
        },
        {
          "en": "Price check and Advanced Trading: on a listing opened with the eye, click a line to sort the listings by it: highest first, then lowest first on a second click, then by price on a third. Each order is a new search of the trade site, unless it was answered in the last 2 minutes. While they aren’t sorted by price, a note says that the first listings aren’t the cheapest.",
          "fr": "Vérification des prix et Échange avancé : sur une annonce ouverte avec l’œil, cliquez sur une ligne pour trier les annonces selon elle : la plus haute valeur d’abord, puis la plus basse au deuxième clic, puis par prix au troisième. Chaque ordre est une nouvelle recherche sur le site d’échange, sauf s’il a été reçu depuis moins de 2 minutes. Tant qu’elles ne sont pas triées par prix, une note dit que les premières annonces ne sont pas les moins chères.",
          "es": "Consulta de precio y Comercio avanzado: en un anuncio abierto con el ojo, haga clic en una línea para ordenar los anuncios por ella: primero el valor más alto, luego el más bajo con un segundo clic y por precio con un tercero. Cada orden es una nueva búsqueda en el sitio de comercio, salvo si se recibió en los últimos 2 minutos. Mientras no estén ordenados por precio, una nota indica que los primeros anuncios no son los más baratos.",
          "ru": "Проверка цены и расширенная торговля: в лоте, открытом кнопкой с глазом, щёлкните по строке, чтобы отсортировать по ней предложения: сначала наибольшие значения, по второму щелчку — наименьшие, по третьему — снова по цене. Каждый порядок — это новый поиск на торговом сайте, если он не был получен за последние 2 минуты. Пока сортировка не по цене, примечание напоминает, что первые предложения не самые дешёвые.",
          "ko": "가격 확인과 고급 거래: 눈 버튼으로 연 매물에서 줄을 클릭하면 그 값으로 매물을 정렬합니다. 처음에는 높은 순, 두 번째 클릭은 낮은 순, 세 번째 클릭은 가격순입니다. 최근 2분 안에 받은 정렬이 아니면 정렬할 때마다 거래소를 새로 검색합니다. 가격순이 아닌 동안에는 처음에 나오는 매물이 가장 싼 것이 아니라는 안내가 표시됩니다.",
          "zh-Hant": "查價與進階交易：在以眼睛按鈕開啟的刊登中，點擊一行即可依其數值排序：先由高到低，點第二次由低到高，點第三次恢復價格排序。每種排序都是對交易網站的一次新搜尋，除非在最近 2 分鐘內已取得。未依價格排序時，會有說明指出最前面的刊登並非最便宜。"
        },
        {
          "en": "Only some lines can be clicked to sort: the ordinary modifiers with a number, physical and elemental damage, critical hit chance, attacks per second, evasion and energy shield. The others can’t for now: implicit, rune, enchantment, fractured and desecrated lines, armour, quality and chaos damage.",
          "fr": "Seules certaines lignes se cliquent pour trier : les modificateurs ordinaires avec un nombre, les dégâts physiques et élémentaires, les chances de coup critique, les attaques par seconde, l’évasion et le bouclier d’énergie. Les autres ne se trient pas pour l’instant : lignes implicites, de runes, d’enchantement, fracturées et profanées, armure, qualité et dégâts du chaos.",
          "es": "Solo algunas líneas permiten ordenar: los modificadores normales con un número, el daño físico y elemental, la probabilidad de golpe crítico, los ataques por segundo, la evasión y el escudo de energía. Las demás no, por ahora: líneas implícitas, de runas, de encantamiento, fracturadas y profanadas, armadura, calidad y daño de caos.",
          "ru": "Сортировать можно только по некоторым строкам: по обычным свойствам с числом, физическому и стихийному урону, шансу критического удара, атакам в секунду, уклонению и энергетическому щиту. По остальным пока нельзя: собственные свойства, руны, зачарования, расколотые и очернённые строки, броня, качество и урон хаосом.",
          "ko": "일부 줄만 클릭해 정렬할 수 있습니다: 수치가 있는 일반 속성, 물리 및 원소 피해, 치명타 명중 확률, 초당 공격 횟수, 회피, 에너지 보호막. 나머지는 아직 정렬할 수 없습니다: 고정, 룬, 인챈트, 분열, 훼손된 줄과 방어도, 퀄리티, 카오스 피해.",
          "zh-Hant": "只有部分的行可以點擊排序：帶有數字的一般詞綴、物理與元素傷害、暴擊率、每秒攻擊次數、閃避值與能量護盾。其他目前還不行：固定、符文、附魔、破裂與褻瀆的行，以及護甲值、品質與混沌傷害。"
        },
        {
          "en": "Currency table: a price that rounding to whole currency changes by more than 5% is still shown, but it is no longer coloured, nor called best or worst. One Orb of Alchemy at 1.5 Exalted Orbs, rounded to 2, wrongly looked like the best deal. A line sends you to the stack, or to a larger one.",
          "fr": "Tableau des monnaies : un prix que l’arrondi à des monnaies entières change de plus de 5 % reste affiché, mais n’est plus coloré, ni dit meilleur ou pire. Un orbe d’alchimie à 1,5 orbe exalté, arrondi à 2, passait à tort pour la meilleure affaire. Une ligne vous renvoie à la pile, ou à une plus grande.",
          "es": "Tabla de monedas: un precio que el redondeo a monedas enteras cambia en más del 5% se sigue mostrando, pero ya no se colorea ni se marca como mejor o peor. Un orbe de alquimia a 1.5 orbes exaltados, redondeado a 2, parecía por error la mejor opción. Una línea le remite a la pila, o a una mayor.",
          "ru": "Таблица валют: цена, которую округление до целых меняет более чем на 5%, по-прежнему показана, но больше не выделяется цветом и не называется лучшей или худшей. Одна сфера алхимии по 1.5 сферы возвышения, округлённая до 2, ошибочно казалась самой выгодной. Строка под ценами советует смотреть стопку или скопировать побольше.",
          "ko": "화폐 표: 정수로 반올림하면서 5% 넘게 달라지는 가격은 계속 표시되지만, 더 이상 색을 넣거나 최고 또는 최악으로 표시하지 않습니다. 1.5 엑잘티드 오브인 연금술의 오브 하나가 2로 반올림되어 가장 유리한 것처럼 잘못 보였습니다. 중첩 전체 가격을 보거나 더 큰 중첩을 복사하라는 안내가 표시됩니다.",
          "zh-Hant": "通貨表：因取整為整數而變動超過 5% 的價格仍會顯示，但不再上色，也不再標示為最佳或最差。一顆價值 1.5 崇高石的點金石取整為 2 後，曾被誤認為最划算。會有一行說明請您查看整疊的價格，或複製較大的一疊。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.48",
  "kind": "features",
  "title": {
    "en": "Unidentified items priced, and the best currency to trade with",
    "fr": "Prix des objets non identifiés, et la meilleure monnaie pour échanger",
    "es": "Precio de los objetos sin identificar y la mejor moneda para comerciar",
    "ru": "Цены неопознанных предметов и лучшая валюта для обмена",
    "ko": "미확인 아이템의 가격과 거래에 가장 좋은 화폐",
    "zh-Hant": "未鑑定物品的價格，以及最划算的交易通貨"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Unidentified magic, rare and unique items can now be price checked: by their base and rarity, among unidentified items only. Their modifiers are hidden, so a unique’s price is that of any unidentified unique of its base: the one you get may be worth much more, or much less.",
          "fr": "Les objets magiques, rares et uniques non identifiés ont maintenant un prix : cherchés par leur base et leur rareté, parmi les objets non identifiés seulement. Leurs modificateurs sont cachés : le prix d’un unique est donc celui de n’importe quel unique non identifié de sa base, et celui que vous obtiendrez peut valoir beaucoup plus, ou beaucoup moins.",
          "es": "Los objetos mágicos, raros y únicos sin identificar ya tienen consulta de precio: por su base y su rareza, solo entre objetos sin identificar. Sus modificadores están ocultos, así que el precio de un único es el de cualquier único sin identificar de su base: el que obtenga puede valer mucho más, o mucho menos.",
          "ru": "Теперь можно проверить цену неопознанных волшебных, редких и уникальных предметов: по основе и редкости, только среди неопознанных. Их свойства скрыты, поэтому цена уникального предмета — это цена любого неопознанного уникального предмета с той же основой: ваш может стоить гораздо больше или гораздо меньше.",
          "ko": "이제 미확인 마법, 희귀, 고유 아이템의 가격도 확인할 수 있습니다. 베이스와 희귀도로, 미확인 아이템 중에서만 검색합니다. 속성이 숨겨져 있으므로 고유 아이템의 가격은 같은 베이스의 모든 미확인 고유 아이템의 가격이며, 실제로 얻는 아이템은 훨씬 비싸거나 훨씬 쌀 수 있습니다.",
          "zh-Hant": "現在可以查詢未鑑定的魔法、稀有與傳奇物品的價格：依基底與稀有度，只在未鑑定的物品中搜尋。它們的詞綴是隱藏的，因此傳奇物品的價格是相同基底的任何未鑑定傳奇物品的價格：您得到的那一件可能貴得多，也可能便宜得多。"
        },
        {
          "en": "Advanced Trading, from an item: the ticked modifiers have the same sliders as the price check, and so do the filters on the left that ask for one of the item’s values. Moving one searches nothing; min and max still take any value. A modifier whose value never changes has no slider.",
          "fr": "Échange avancé, à partir d’un objet : les modificateurs cochés ont les mêmes curseurs que la vérification de prix, comme les filtres de gauche qui demandent une valeur de l’objet. Bouger un curseur ne lance aucune recherche ; min et max acceptent toujours n’importe quelle valeur. Un modificateur dont la valeur ne change jamais n’a pas de curseur.",
          "es": "Comercio avanzado, a partir de un objeto: los modificadores marcados tienen los mismos controles deslizantes que la consulta de precio, igual que los filtros de la izquierda que piden un valor del objeto. Mover uno no busca nada; mín. y máx. siguen aceptando cualquier valor. Un modificador cuyo valor nunca cambia no tiene control deslizante.",
          "ru": "Расширенная торговля, начатая с предмета: у отмеченных свойств такие же ползунки, как в проверке цены, как и у фильтров слева, которые запрашивают значение предмета. Перемещение ползунка ничего не ищет; в поля минимума и максимума по-прежнему можно ввести любое значение. У свойства, значение которого не меняется, ползунка нет.",
          "ko": "아이템에서 시작한 고급 거래: 선택한 속성에 가격 확인과 같은 슬라이더가 있으며, 아이템의 수치를 묻는 왼쪽 필터에도 있습니다. 슬라이더를 움직여도 검색하지 않으며, 최소와 최대에는 여전히 어떤 값이든 입력할 수 있습니다. 값이 변하지 않는 속성에는 슬라이더가 없습니다.",
          "zh-Hant": "從物品開始的進階交易：已勾選的詞綴有與查價相同的滑桿，左側要求物品數值的篩選條件也有。移動滑桿不會進行搜尋；最小值與最大值仍可輸入任何數值。數值固定不變的詞綴沒有滑桿。"
        },
        {
          "en": "The trade-site login and travel to a seller’s hideout are now two separate choices in Options → Price check. You can save your login for your searches without turning travel on. Travel is off by default, and nothing changes if you had turned it on. While it is off, no house button is shown.",
          "fr": "La connexion au site d’échange et le voyage au repaire d’un vendeur sont maintenant deux choix séparés dans Options → Prix. Vous pouvez enregistrer votre connexion pour vos recherches sans activer le voyage. Le voyage est désactivé par défaut, et rien ne change si vous l’aviez activé. Tant qu’il est désactivé, aucun bouton maison n’est affiché.",
          "es": "La sesión del sitio de comercio y el viaje a la guarida de un vendedor son ahora dos opciones separadas en Opciones → Consulta de precio. Puede guardar su sesión para sus búsquedas sin activar el viaje. El viaje está desactivado por defecto, y nada cambia si ya lo había activado. Mientras está desactivado, no se muestra ningún botón de casa.",
          "ru": "Вход на торговый сайт и переход в убежище продавца теперь выбираются отдельно в «Настройки → Проверка цены». Можно сохранить вход для поисков, не включая переход. Переход по умолчанию выключен; если вы его уже включили, ничего не меняется. Пока он выключен, кнопки с домом не показываются.",
          "ko": "거래소 로그인과 판매자의 은신처로 이동은 이제 옵션 → 가격 확인에서 따로 선택합니다. 이동을 켜지 않고도 검색용으로 로그인을 저장할 수 있습니다. 이동은 기본으로 꺼져 있으며, 이미 켜 두었다면 달라지는 것이 없습니다. 꺼져 있는 동안에는 집 버튼이 표시되지 않습니다.",
          "zh-Hant": "交易網站登入與前往賣家的藏身處現在是「選項 → 查價」中兩個獨立的選擇。您可以儲存登入供搜尋使用，而不必開啟前往功能。前往功能預設關閉；若您先前已開啟，則一切不變。關閉時不會顯示房屋按鈕。"
        },
        {
          "en": "Turning travel off now keeps your login for your searches. Sign out deletes it from your PC and turns travel off. The login gives access to your account, and GGG hasn’t documented this use for other apps: it is at your own risk.",
          "fr": "Désactiver le voyage garde maintenant votre connexion pour vos recherches. Se déconnecter la supprime de votre PC et désactive le voyage. Cette connexion donne accès à votre compte, et GGG n’a pas documenté cet usage pour les autres applications : c’est à vos risques.",
          "es": "Desactivar el viaje conserva ahora su sesión para sus búsquedas. Cerrar sesión la elimina de su PC y desactiva el viaje. La sesión da acceso a su cuenta, y GGG no ha documentado este uso para otras aplicaciones: es bajo su propia responsabilidad.",
          "ru": "Теперь при выключении перехода вход сохраняется для ваших поисков. «Выйти» удаляет его с вашего ПК и выключает переход. Этот вход даёт доступ к вашему аккаунту, а GGG не документировала такое использование для других приложений: это на ваш страх и риск.",
          "ko": "이제 이동을 꺼도 검색을 위해 로그인이 유지됩니다. 로그아웃하면 PC에서 로그인이 삭제되고 이동도 꺼집니다. 이 로그인은 계정에 접근할 수 있게 하며, GGG는 다른 앱의 이러한 사용을 문서화하지 않았습니다. 위험은 본인 부담입니다.",
          "zh-Hant": "現在關閉前往功能時，會保留您的登入供搜尋使用。登出會從您的電腦刪除登入並關閉前往功能。此登入可存取您的帳號，且 GGG 並未針對其他應用程式記載此用途：風險由您自負。"
        },
        {
          "en": "Currency, runes, essences, fragments…: under the price, poe.ninja’s rates in Divine, Exalted and Chaos Orbs show which currency is best and worst to sell or buy with. Next to each exact rate is the nearest whole number, since only whole currency can be traded: best and worst go by it, for one item and for the stack you copied. A pair with too few trades isn’t compared, and the game’s exchange can differ.",
          "fr": "Monnaies, runes, essences, fragments… : sous le prix, les taux de poe.ninja en orbes divins, exaltés et du chaos montrent la meilleure et la pire monnaie pour vendre ou acheter. À côté de chaque taux exact se trouve le nombre entier le plus proche, car on n’échange que des monnaies entières : le meilleur et le pire le suivent, pour un objet et pour la pile copiée. Une paire trop peu échangée n’est pas comparée, et la bourse du jeu peut différer.",
          "es": "Monedas, runas, esencias, fragmentos…: bajo el precio, las tasas de poe.ninja en orbes divinos, exaltados y de caos muestran la mejor y la peor moneda para vender o comprar. Junto a cada tasa exacta está el número entero más cercano, porque solo se comercia con monedas enteras: el mejor y el peor se basan en él, para un objeto y para la pila copiada. Un par con muy pocos intercambios no se compara, y el intercambio del juego puede ser distinto.",
          "ru": "Валюта, руны, сущности, фрагменты…: под ценой курсы poe.ninja в божественных сферах, сферах возвышения и сферах хаоса показывают, какой валютой лучше и хуже всего продавать или покупать. Рядом с каждым точным курсом — ближайшее целое число, так как обменивать можно только целую валюту: лучшее и худшее определяются по нему, для одного предмета и для скопированной стопки. Пара, которой торгуют слишком мало, не сравнивается, а курс на бирже игры может отличаться.",
          "ko": "화폐, 룬, 에센스, 조각 등: 가격 아래에 신성한 오브, 엑잘티드 오브, 카오스 오브로 된 poe.ninja 시세가 표시되어, 팔거나 살 때 가장 좋은 화폐와 가장 나쁜 화폐를 알려 줍니다. 화폐는 정수로만 거래할 수 있으므로 정확한 시세 옆에 가장 가까운 정수가 표시되며, 최고와 최악은 이 정수를 기준으로 하나와 복사한 묶음에 대해 정해집니다. 거래가 너무 적은 쌍은 비교하지 않으며, 게임 내 거래소와 다를 수 있습니다.",
          "zh-Hant": "通貨、符文、精髓、碎片等：價格下方以神聖石、崇高石與混沌石顯示 poe.ninja 的匯率，指出出售或購買時最佳與最差的通貨。通貨只能以整數交易，因此每個精確匯率旁都有最接近的整數：最佳與最差依此判斷，分別針對單個物品與您複製的整疊。交易太少的配對不會比較，且可能與遊戲內的交易所不同。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.47",
  "kind": "features",
  "title": {
    "en": "Fewer wasted trade searches",
    "fr": "Moins de recherches gaspillées sur le site d’échange",
    "es": "Menos búsquedas desperdiciadas en el sitio de comercio",
    "ru": "Меньше лишних запросов к торговому сайту",
    "ko": "낭비되는 거래소 검색 감소",
    "zh-Hant": "減少浪費的交易搜尋"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Price check and Advanced Trading: an item opened with the eye has a “Compare with my item” button. It lists what that listing gives more, less or differently than the item you copied: defences, damage, life, resistances, attributes, every other line, and both gear scores. No extra request is sent.",
          "fr": "Vérification des prix et commerce avancé : un objet ouvert avec l’œil a un bouton « Comparer avec mon objet ». Il liste ce que cette annonce donne en plus, en moins ou autrement que l’objet copié : défenses, dégâts, vie, résistances, attributs, toutes les autres lignes et les deux scores d’équipement. Aucune requête de plus n’est envoyée.",
          "es": "Consulta de precios y comercio avanzado: un objeto abierto con el ojo tiene un botón «Comparar con mi objeto». Muestra lo que ese anuncio da de más, de menos o distinto que el objeto copiado: defensas, daño, vida, resistencias, atributos, todas las demás líneas y ambas puntuaciones de equipo. No se envía ninguna petición adicional.",
          "ru": "Проверка цен и расширенная торговля: у предмета, открытого кнопкой с глазом, есть кнопка «Сравнить с моим предметом». Она показывает, что этот лот даёт больше, меньше или иначе, чем скопированный предмет: защиту, урон, здоровье, сопротивления, характеристики, все остальные строки и обе оценки снаряжения. Дополнительных запросов нет.",
          "ko": "가격 확인과 고급 거래: 눈 버튼으로 연 아이템에 ‘내 아이템과 비교’ 버튼이 있습니다. 복사한 아이템보다 많거나 적거나 다른 점을 보여 줍니다: 방어 수치, 피해, 생명력, 저항, 능력치, 나머지 모든 줄과 두 장비 점수. 추가 요청은 보내지 않습니다.",
          "zh-Hant": "價格查詢與進階交易：以眼睛按鈕開啟的物品有「與我的物品比較」按鈕，列出此販售物品比你複製的物品多了、少了或不同的內容：防禦、傷害、生命、抗性、屬性、其他所有詞綴，以及兩者的裝備評分。不會送出額外請求。"
        },
        {
          "en": "Normal (white) and magic (blue) items are now searched among items of the same rarity; rare items as before. It is on by default, and turned on once for existing players too. Change it for one search in the Rarity list, or for good in Options → Price check.",
          "fr": "Les objets normaux (blancs) et magiques (bleus) sont maintenant recherchés parmi les objets de la même rareté ; les rares, comme avant. C’est activé par défaut, et activé une fois aussi pour les joueurs existants. Changez-le pour une recherche dans la liste Rareté, ou pour de bon dans Options → Prix.",
          "es": "Los objetos normales (blancos) y mágicos (azules) se buscan ahora entre los objetos de la misma rareza; los raros, como antes. Está activado por defecto, y se activa una vez también para los jugadores existentes. Cámbielo para una búsqueda en la lista Rareza, o de forma permanente en Opciones → Consulta de precio.",
          "ru": "Обычные (белые) и волшебные (синие) предметы теперь ищутся среди предметов той же редкости; редкие — как раньше. Это включено по умолчанию и один раз включается и у тех, кто уже пользуется программой. Изменить можно для одного поиска в списке «Редкость» или насовсем в «Настройки → Проверка цены».",
          "ko": "이제 일반(흰색) 및 마법(파란색) 아이템은 같은 희귀도의 아이템 중에서 검색합니다. 희귀 아이템은 이전과 같습니다. 기본으로 켜져 있으며, 기존 사용자에게도 한 번 켜집니다. 한 번의 검색은 희귀도 목록에서, 계속 적용하려면 옵션 → 가격 확인에서 바꾸세요.",
          "zh-Hant": "普通（白色）與魔法（藍色）物品現在會在相同稀有度的物品中搜尋；稀有物品與之前相同。此功能預設開啟，現有玩家也會自動開啟一次。可在「稀有度」清單中變更單次搜尋，或在「選項 → 查價」中永久變更。"
        },
        {
          "en": "Price check: hover the item’s name to see the bases of the same type, as in the mod check.",
          "fr": "Vérification de prix : survolez le nom de l’objet pour voir les bases du même type, comme dans l’analyse des mods.",
          "es": "Consulta de precio: pase el cursor sobre el nombre del objeto para ver las bases del mismo tipo, como en la revisión de mods.",
          "ru": "Проверка цены: наведите курсор на название предмета, чтобы увидеть основы того же типа, как в проверке свойств.",
          "ko": "가격 확인: 아이템 이름에 마우스를 올리면 속성 확인처럼 같은 유형의 베이스 목록이 표시됩니다.",
          "zh-Hant": "查價：將滑鼠移到物品名稱上，即可查看相同類型的基底，與詞綴檢查相同。"
        },
        {
          "en": "Advanced Crafting: only what works on the item is listed at first. The number of hidden methods is shown; untick the box to see them all.",
          "fr": "Artisanat avancé : au départ, seul ce qui marche sur l’objet est listé. Le nombre de méthodes masquées est indiqué ; décochez la case pour tout voir.",
          "es": "Fabricación avanzada: al inicio solo se muestra lo que funciona en el objeto. Se indica cuántos métodos están ocultos; desmarque la casilla para verlos todos.",
          "ru": "Расширенный крафт: сначала показано только то, что действует на предмет. Указано, сколько способов скрыто; снимите отметку, чтобы увидеть все.",
          "ko": "고급 제작: 처음에는 아이템에 쓸 수 있는 것만 표시됩니다. 숨겨진 방법의 수가 표시되며, 선택을 해제하면 모두 볼 수 있습니다.",
          "zh-Hant": "進階製作：一開始只列出適用於物品的方法。會顯示隱藏的方法數量；取消勾選即可查看全部。"
        },
        {
          "en": "The same search asked again within two minutes shows the same result, with its age, and sends nothing. The Refresh button asks the trade site again.",
          "fr": "La même recherche refaite dans les deux minutes montre le même résultat, avec son âge, et n’envoie rien. Le bouton Actualiser interroge de nouveau le site d’échange.",
          "es": "La misma búsqueda repetida en menos de dos minutos muestra el mismo resultado, con su antigüedad, y no envía nada. El botón Actualizar vuelve a preguntar al sitio de comercio.",
          "ru": "Тот же поиск, повторённый в течение двух минут, показывает тот же результат и его возраст и ничего не отправляет. Кнопка «Обновить» снова запрашивает торговый сайт.",
          "ko": "같은 검색을 2분 안에 다시 하면 같은 결과를 경과 시간과 함께 보여 주고 아무것도 보내지 않습니다. 새로 고침 버튼을 누르면 거래소에 다시 요청합니다.",
          "zh-Hant": "兩分鐘內再次進行相同的搜尋，會顯示相同的結果及其經過時間，且不會傳送任何內容。「重新整理」按鈕會再次詢問交易網站。"
        },
        {
          "en": "When the trade site asks to wait, the time left is counted down.",
          "fr": "Quand le site d’échange demande d’attendre, le temps restant s’affiche en compte à rebours.",
          "es": "Cuando el sitio de comercio pide esperar, se muestra la cuenta atrás del tiempo restante.",
          "ru": "Когда торговый сайт просит подождать, показан обратный отсчёт оставшегося времени.",
          "ko": "거래소가 대기를 요구하면 남은 시간이 카운트다운으로 표시됩니다.",
          "zh-Hant": "交易網站要求等待時，會倒數顯示剩餘時間。"
        },
        {
          "en": "If travel to a seller’s hideout is on and your trade-site login is saved, your price checks and searches now use that login automatically, so the site can link them to your account. To avoid it, sign out or turn travel off in Options → Price check: searches then go without an account. No login saved: nothing changes.",
          "fr": "Si le voyage au repaire d’un vendeur est activé et votre connexion au site d’échange enregistrée, vos vérifications de prix et vos recherches utilisent maintenant cette connexion automatiquement : le site peut donc les relier à votre compte. Pour l’éviter, déconnectez-vous ou désactivez le voyage dans Options → Prix : les recherches partent alors sans compte. Aucune connexion enregistrée : rien ne change.",
          "es": "Si el viaje a la guarida de un vendedor está activado y su sesión del sitio de comercio está guardada, sus consultas de precio y búsquedas usan ahora esa sesión automáticamente, así que el sitio puede vincularlas a su cuenta. Para evitarlo, cierre la sesión o desactive el viaje en Opciones → Consulta de precio: las búsquedas se envían entonces sin cuenta. Sin sesión guardada, nada cambia.",
          "ru": "Если переход в убежище продавца включён и вход на торговый сайт сохранён, проверки цены и поиски теперь автоматически используют этот вход, поэтому сайт может связать их с вашим аккаунтом. Чтобы этого не было, выйдите или выключите переход в «Настройки → Проверка цены»: тогда поиск идёт без аккаунта. Если вход не сохранён, ничего не меняется.",
          "ko": "판매자의 은신처로 이동하는 기능이 켜져 있고 거래소 로그인이 저장되어 있으면, 이제 가격 확인과 검색에 그 로그인이 자동으로 사용되므로 사이트가 이를 내 계정과 연결할 수 있습니다. 원하지 않으면 옵션 → 가격 확인에서 로그아웃하거나 이동 기능을 끄세요. 그러면 계정 없이 검색합니다. 저장된 로그인이 없으면 달라지는 것이 없습니다.",
          "zh-Hant": "若已開啟前往賣家藏身處的功能並儲存了交易網站的登入，現在查價與搜尋會自動使用該登入，因此網站可以將它們與您的帳號連結。若要避免，請在「選項 → 查價」中登出或關閉前往功能：之後的搜尋就不會使用帳號。未儲存登入時，一切不變。"
        },
        {
          "en": "When the site recognises the account, it allows more searches: up to 60 in 5 minutes instead of 30, but still 15 a minute (measured on 27 December 2026). This isn’t guaranteed: GGG can change these limits, and you may still have to wait. Travel remains at your own risk: don’t turn it on just for this.",
          "fr": "Quand le site reconnaît le compte, il laisse faire plus de recherches : jusqu’à 60 en 5 minutes au lieu de 30, mais toujours 15 par minute (mesuré le 27 décembre 2026). Ce n’est pas garanti : GGG peut changer ces limites, et il faudra parfois encore attendre. Le voyage reste à vos risques : ne l’activez pas seulement pour cela.",
          "es": "Cuando el sitio reconoce la cuenta, permite más búsquedas: hasta 60 en 5 minutos en lugar de 30, pero siguen siendo 15 por minuto (medido el 27 de diciembre de 2026). No está garantizado: GGG puede cambiar estos límites y es posible que aún tenga que esperar. El viaje sigue siendo bajo su propia responsabilidad: no lo active solo para esto.",
          "ru": "Когда сайт распознаёт аккаунт, он разрешает больше поисков: до 60 за 5 минут вместо 30, но по-прежнему 15 в минуту (измерено 27 декабря 2026 года). Это не гарантировано: GGG может изменить эти лимиты, и иногда всё равно придётся ждать. Переход остаётся на ваш страх и риск: не включайте его только ради этого.",
          "ko": "사이트가 계정을 인식하면 더 많은 검색을 허용합니다. 5분에 30회 대신 최대 60회이지만, 분당 15회는 그대로입니다(2026년 12월 27일 측정). 보장되는 것은 아닙니다. GGG가 이 제한을 바꿀 수 있으며 여전히 기다려야 할 수도 있습니다. 이동 기능의 위험은 여전히 본인 부담이므로 이것만을 위해 켜지 마세요.",
          "zh-Hant": "網站識別帳號時，會允許更多搜尋：5 分鐘內最多 60 次，而非 30 次，但每分鐘仍為 15 次（2026 年 12 月 27 日測得）。這並非保證：GGG 可能會更改這些限制，您仍可能需要等待。前往功能的風險仍由您自負：請勿只為此而開啟。"
        },
        {
          "en": "If the site no longer recognises this login, LazyPoe2 stops sending it and says so; save a new one to use it again.",
          "fr": "Si le site ne reconnaît plus cette connexion, LazyPoe2 cesse de l’envoyer et le dit ; enregistrez-en une nouvelle pour l’utiliser de nouveau.",
          "es": "Si el sitio ya no reconoce esta sesión, LazyPoe2 deja de enviarla y lo dice; guarde una nueva para volver a usarla.",
          "ru": "Если сайт больше не распознаёт этот вход, LazyPoe2 перестаёт его отправлять и сообщает об этом; сохраните новый, чтобы снова его использовать.",
          "ko": "사이트가 이 로그인을 더 이상 인식하지 못하면 LazyPoe2는 전송을 멈추고 이를 알려 줍니다. 다시 사용하려면 새로 저장하세요.",
          "zh-Hant": "若網站不再識別此登入，LazyPoe2 會停止傳送並告知您；儲存新的登入即可再次使用。"
        },
        {
          "en": "The gear score of a listing now counts each of its modifiers once, as on your own item: a modifier written on two lines counted twice.",
          "fr": "Le score d’équipement d’une annonce compte maintenant chaque modificateur une seule fois, comme sur votre objet : un modificateur écrit sur deux lignes comptait deux fois.",
          "es": "La puntuación de equipo de un anuncio cuenta ahora cada modificador una sola vez, como en su objeto: un modificador escrito en dos líneas contaba dos veces.",
          "ru": "Оценка снаряжения лота теперь учитывает каждое свойство один раз, как у вашего предмета: свойство, записанное в две строки, считалось дважды.",
          "ko": "매물의 장비 점수가 이제 내 아이템처럼 속성마다 한 번만 계산됩니다. 두 줄로 적힌 속성은 두 번 계산되었습니다.",
          "zh-Hant": "販售物品的裝備評分現在每個詞綴只計算一次，與你的物品相同：以往寫成兩行的詞綴會計算兩次。"
        },
        {
          "en": "Fixed: an essence is no longer offered when the item already has a modifier of the same family, as the game refuses it (Greater Essence of Opulence on a magic ring with an item rarity suffix, for example).",
          "fr": "Corrigé : une essence n’est plus proposée quand l’objet a déjà un modificateur de la même famille, car le jeu la refuse (Greater Essence of Opulence sur un anneau magique avec un suffixe de rareté des objets, par exemple).",
          "es": "Corregido: ya no se ofrece una esencia cuando el objeto ya tiene un modificador de la misma familia, porque el juego la rechaza (Greater Essence of Opulence en un anillo mágico con un sufijo de rareza de objetos, por ejemplo).",
          "ru": "Исправлено: сущность больше не предлагается, если на предмете уже есть свойство того же семейства, так как игра её не примет (например, Greater Essence of Opulence на волшебном кольце с суффиксом редкости предметов).",
          "ko": "수정: 아이템에 같은 계열의 속성이 이미 있으면 게임이 거부하므로 에센스를 더 이상 제안하지 않습니다(예: 아이템 희귀도 접미어가 있는 마법 반지에 Greater Essence of Opulence).",
          "zh-Hant": "已修正：物品已有相同類別的詞綴時，遊戲會拒絕使用精髓，因此不再提供該精髓（例如帶有物品稀有度後綴的魔法戒指上的 Greater Essence of Opulence）。"
        },
        {
          "en": "Fixed: a missing price no longer hides the modifier guaranteed by an essence, an alloy or a liquid emotion.",
          "fr": "Corrigé : un prix manquant ne cache plus le modificateur garanti par une essence, un alliage ou une émotion liquide.",
          "es": "Corregido: un precio que falta ya no oculta el modificador garantizado por una esencia, una aleación o una emoción líquida.",
          "ru": "Исправлено: отсутствующая цена больше не скрывает свойство, которое гарантирует сущность, сплав или жидкая эмоция.",
          "ko": "수정: 가격이 없어도 에센스, 합금, 액체 감정이 보장하는 속성이 더 이상 가려지지 않습니다.",
          "zh-Hant": "已修正：缺少價格時，不再遮住精髓、合金或液態情緒所保證的詞綴。"
        },
        {
          "en": "The search of the crafting methods is faster.",
          "fr": "La recherche des méthodes de craft est plus rapide.",
          "es": "La búsqueda de los métodos de fabricación es más rápida.",
          "ru": "Поиск способов создания работает быстрее.",
          "ko": "제작 방법 검색이 더 빨라졌습니다.",
          "zh-Hant": "製作方法的搜尋更快了。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.46",
  "kind": "features",
  "title": {
    "en": "The mod check shows runes, enchantments, implicits and granted skills",
    "fr": "L’analyse des mods montre les runes, enchantements, implicites et compétences conférées",
    "es": "La revisión de mods muestra runas, encantamientos, implícitos y habilidades otorgadas",
    "ru": "Проверка свойств показывает руны, зачарования, собственные свойства и даруемые умения",
    "ko": "속성 확인에 룬, 인챈트, 고정 속성, 부여된 스킬 표시",
    "zh-Hant": "詞綴檢查顯示符文、附魔、固定詞綴與賦予的技能"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Alt + V now shows, above the prefixes, the lines that were missing: implicits, enchantments, granted skills and the effects of runes. For every item type and rarity, uniques included.",
          "fr": "Alt + V montre maintenant, au-dessus des préfixes, les lignes qui manquaient : implicites, enchantements, compétences conférées et effets des runes. Pour tous les types d’objets et toutes les raretés, uniques compris.",
          "es": "Alt + V muestra ahora, encima de los prefijos, las líneas que faltaban: implícitos, encantamientos, habilidades otorgadas y efectos de las runas. Para todos los tipos de objeto y rarezas, únicos incluidos.",
          "ru": "Alt + V теперь показывает над префиксами строки, которых не хватало: собственные свойства, зачарования, даруемые умения и эффекты рун. Для всех типов и редкостей предметов, включая уникальные.",
          "ko": "이제 Alt + V를 누르면 접두어 위에 그동안 빠져 있던 줄이 표시됩니다: 고정 속성, 인챈트, 부여된 스킬, 룬 효과. 고유 아이템을 포함한 모든 아이템 종류와 희귀도에 적용됩니다.",
          "zh-Hant": "按 Alt + V 時，前綴上方現在會顯示先前缺少的內容：固定詞綴、附魔、賦予的技能與符文效果。適用於所有物品類型與稀有度，包括傳奇物品。"
        },
        {
          "en": "The rune’s name is written beside its effect when only one can give it; otherwise the line is shown alone. Tiers, free slots and gear score don’t change.",
          "fr": "Le nom de la rune est écrit à côté de son effet quand une seule peut le donner ; sinon, la ligne est montrée seule. Les tiers, les places libres et le score d’équipement ne changent pas.",
          "es": "El nombre de la runa aparece junto a su efecto cuando solo una puede darlo; si no, la línea se muestra sola. Los grados, los espacios libres y la puntuación de equipo no cambian.",
          "ru": "Название руны написано рядом с её эффектом, если его может дать только одна руна; иначе показана только сама строка. Тиры, свободные места и оценка экипировки не меняются.",
          "ko": "그 효과를 줄 수 있는 룬이 하나뿐이면 효과 옆에 룬 이름이 표시되고, 그렇지 않으면 줄만 표시됩니다. 등급, 빈 자리, 장비 점수는 바뀌지 않습니다.",
          "zh-Hant": "只有一種符文能提供該效果時，會在效果旁顯示符文名稱；否則只顯示該行內容。階層、空位與裝備評分不變。"
        },
        {
          "en": "Known limit: with a simple copy (Ctrl+C, without the modifiers’ types and tiers; the overlay says so), implicits aren’t read.",
          "fr": "Limite connue : avec une copie simple (Ctrl+C, sans les types ni les tiers des modificateurs ; l’overlay le signale), les implicites ne sont pas lus.",
          "es": "Límite conocido: con una copia simple (Ctrl+C, sin los tipos ni los grados de los modificadores; el overlay lo indica), los implícitos no se leen.",
          "ru": "Известное ограничение: при простой копии (Ctrl+C, без типов и тиров свойств; оверлей об этом сообщает) собственные свойства не читаются.",
          "ko": "알려진 제한: 단순 복사(Ctrl+C, 속성의 종류와 등급이 없는 경우. 오버레이에 표시됩니다)에서는 고정 속성을 읽지 않습니다.",
          "zh-Hant": "已知限制：使用簡易複製（Ctrl+C，不含詞綴類型與階層；疊加視窗會提示）時，不會讀取固定詞綴。"
        },
        {
          "en": "Fixed: in a narrow main window, the texts of the home page and the Wealth table no longer go past the edge.",
          "fr": "Corrigé : dans une fenêtre principale étroite, les textes de l’accueil et le tableau Richesse ne dépassent plus du bord.",
          "es": "Corregido: en una ventana principal estrecha, los textos de la página de inicio y la tabla de riqueza ya no se salen del borde.",
          "ru": "Исправлено: в узком главном окне тексты главной страницы и таблица богатства больше не выходят за край.",
          "ko": "수정: 메인 창이 좁을 때 홈 화면의 글과 재산 표가 더 이상 창 밖으로 넘치지 않습니다.",
          "zh-Hant": "已修正：主視窗較窄時，首頁文字與財富表格不再超出邊界。"
        }
      ]
    }
  ]
},
{
  "version": "0.3.45",
  "kind": "features",
  "title": {
    "en": "Korean and Traditional Chinese, in beta",
    "fr": "Coréen et chinois traditionnel, en bêta",
    "es": "Coreano y chino tradicional, en beta",
    "ru": "Корейский и традиционный китайский, бета",
    "ko": "한국어와 중국어 번체 (베타)",
    "zh-Hant": "韓文與繁體中文（測試版）"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New languages: Korean and Traditional Chinese, for the whole interface and for items copied from a game in these languages. Choose the language yourself in Options → Language and window → Language: it is never picked automatically.",
          "fr": "Nouvelles langues : coréen et chinois traditionnel, pour toute l’interface et pour les objets copiés depuis un jeu dans ces langues. Choisissez la langue à la main dans Options → Langue et fenêtre → Langue : elle n’est jamais choisie automatiquement.",
          "es": "Nuevos idiomas: coreano y chino tradicional, para toda la interfaz y para los objetos copiados de un juego en estos idiomas. Elija el idioma usted mismo en Opciones → Idioma y ventana → Idioma: nunca se elige automáticamente.",
          "ru": "Новые языки: корейский и традиционный китайский — для всего интерфейса и для предметов, скопированных из игры на этих языках. Выберите язык сами в «Настройки → Язык и окно → Язык»: автоматически он никогда не выбирается.",
          "ko": "새 언어: 한국어와 중국어 번체. 인터페이스 전체와, 이 언어들로 된 게임에서 복사한 아이템을 지원합니다. 언어는 옵션 → 언어 및 창 → 언어에서 직접 선택하세요. 자동으로 선택되지 않습니다.",
          "zh-Hant": "新語言：韓文與繁體中文，適用於整個介面，以及從這些語言的遊戲中複製的物品。請在「選項 → 語言與視窗 → 語言」中自行選擇：不會自動選用。"
        },
        {
          "en": "Spanish, Russian, Korean and Traditional Chinese are now marked Beta: translated by AI. The developer doesn't speak these languages, so mistakes are likely. Please report them! The buttons are under the language, in the options.",
          "fr": "L’espagnol, le russe, le coréen et le chinois traditionnel portent maintenant la marque Bêta : traduits par une IA. Le développeur ne parle pas ces langues : des erreurs sont probables. Merci de les signaler ! Les boutons sont sous la langue, dans les options.",
          "es": "El español, el ruso, el coreano y el chino tradicional llevan ahora la marca Beta: traducidos por IA. El desarrollador no habla estos idiomas, así que es probable que haya errores. ¡Por favor, avísele de ellos! Los botones están debajo del idioma, en las opciones.",
          "ru": "Испанский, русский, корейский и традиционный китайский теперь отмечены как бета: переведено ИИ. Разработчик не говорит на этих языках, поэтому ошибки вероятны. Пожалуйста, сообщайте о них! Кнопки находятся под выбором языка в настройках.",
          "ko": "스페인어, 러시아어, 한국어, 중국어 번체에 이제 베타 표시가 붙습니다. AI가 번역했습니다. 개발자는 이 언어들을 할 줄 모르므로 오류가 있을 가능성이 높습니다. 오류를 발견하면 꼭 알려 주세요! 신고 버튼은 옵션의 언어 아래에 있습니다.",
          "zh-Hant": "西班牙文、俄文、韓文與繁體中文現在標示為測試版：由 AI 翻譯。開發者不會說這些語言，因此很可能有錯誤。發現錯誤請回報！按鈕位於選項中的語言下方。"
        },
        {
          "en": "These translations haven't been reviewed by native speakers, nor tried in the real game. With the game in Russian, Korean or Traditional Chinese, Alt + B can't read the texts on screen yet (Well of Souls, Runeshape tome), and the time given by /played isn't read either.",
          "fr": "Ces traductions n’ont pas été relues par des personnes dont c’est la langue maternelle, ni essayées dans le vrai jeu. Avec le jeu en russe, coréen ou chinois traditionnel, Alt + B ne sait pas encore lire les textes à l’écran (Puits des âmes, tome de Runeshape), et le temps donné par /played n’est pas lu non plus.",
          "es": "Ningún hablante nativo ha revisado estas traducciones, ni se han probado en el juego real. Con el juego en ruso, coreano o chino tradicional, Alt + B aún no puede leer los textos en pantalla (Pozo de las almas, tomo de Runeshape), y tampoco se lee el tiempo que da /played.",
          "ru": "Эти переводы не проверены носителями языка и не опробованы в самой игре. Если игра на русском, корейском или традиционном китайском, Alt + B пока не читает тексты на экране (Колодец душ, том рунотворческих узоров), и время из /played тоже не читается.",
          "ko": "이 번역들은 원어민이 확인하지 않았고 실제 게임에서 시험하지도 않았습니다. 게임이 러시아어, 한국어, 중국어 번체일 때는 아직 Alt + B로 화면의 텍스트(영혼의 우물, Runeshape 고서)를 읽을 수 없고, /played가 알려 주는 시간도 읽을 수 없습니다.",
          "zh-Hant": "這些翻譯未經母語人士檢查，也未在實際遊戲中測試。遊戲為俄文、韓文或繁體中文時，Alt + B 尚無法讀取畫面上的文字（靈魂之井、符文塑形典籍），也無法讀取 /played 提供的時間。"
        },
        {
          "en": "Fixed, with the game in Russian: the skill gem Elemental Conflux (Слияние стихий) was taken for the support gem Elemental Confluence, and got its price. When the copied text can't tell two gems of the same name apart, the gem is left unrecognised.",
          "fr": "Corrigé, avec le jeu en russe : la gemme de compétence Elemental Conflux (Слияние стихий) était prise pour la gemme de soutien Elemental Confluence, et recevait son prix. Quand le texte copié ne permet pas de distinguer deux gemmes de même nom, la gemme n’est pas reconnue.",
          "es": "Corregido, con el juego en ruso: la gema de habilidad Elemental Conflux (Слияние стихий) se confundía con la gema de asistencia Elemental Confluence y recibía su precio. Cuando el texto copiado no permite distinguir dos gemas con el mismo nombre, la gema queda sin reconocer.",
          "ru": "Исправлено для игры на русском: камень умения Elemental Conflux («Слияние стихий») принимался за камень поддержки Elemental Confluence и получал его цену. Если по скопированному тексту нельзя различить два камня с одинаковым названием, камень остаётся нераспознанным.",
          "ko": "수정(게임이 러시아어일 때): 스킬 젬 Elemental Conflux(Слияние стихий)를 보조 젬 Elemental Confluence로 잘못 인식해 그 가격을 표시하던 문제를 고쳤습니다. 복사한 텍스트로 이름이 같은 두 젬을 구별할 수 없으면 젬을 인식하지 않습니다.",
          "zh-Hant": "已修正（遊戲為俄文時）：技能寶石 Elemental Conflux（Слияние стихий）曾被誤認為輔助寶石 Elemental Confluence，並顯示其價格。若複製的文字無法區分兩個同名寶石，該寶石將不予辨識。"
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.44",
  "kind": "fixes",
  "title": {
    "en": "Backgrounds are back on older WebView2",
    "fr": "Les fonds reviennent avec un ancien WebView2",
    "es": "Los fondos vuelven con un WebView2 antiguo",
    "ru": "Фон снова виден в старых версиях WebView2"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Fixed: with an old version of Microsoft WebView2 (109, for example), the backgrounds of the overlay disappeared and the Background opacity slider did nothing.",
          "fr": "Corrigé : avec une ancienne version de Microsoft WebView2 (la 109, par exemple), les fonds de l’overlay disparaissaient et le curseur Opacité du fond ne faisait rien.",
          "es": "Corregido: con una versión antigua de Microsoft WebView2 (la 109, por ejemplo), los fondos del overlay desaparecían y el control de opacidad del fondo no hacía nada.",
          "ru": "Исправлено: со старой версией Microsoft WebView2 (например, 109) фон оверлея исчезал, а ползунок непрозрачности фона ничего не менял."
        },
        {
          "en": "Options → Overlay → Background opacity now acts on every background of the overlay: header, rows, notices, buttons, icons and the bottom bar. Texts and images stay sharp; at 100 % everything is solid.",
          "fr": "Options → Overlay → Opacité du fond agit maintenant sur tous les fonds de l’overlay : en-tête, lignes, avis, boutons, icônes et barre du bas. Les textes et les images restent nets ; à 100 %, tout est plein.",
          "es": "La opacidad del fondo (Opciones → Overlay) actúa ahora sobre todos los fondos del overlay: cabecera, líneas, avisos, botones, iconos y barra inferior. Los textos y las imágenes siguen nítidos; al 100 % todo es opaco.",
          "ru": "Непрозрачность фона (Настройки → Оверлей) теперь действует на весь фон оверлея: заголовок, строки, уведомления, кнопки, значки и нижнюю панель. Текст и изображения остаются чёткими; при 100 % всё непрозрачно."
        },
        {
          "en": "“Copy diagnostic info” now includes the WebView2 version.",
          "fr": "« Copier les infos de diagnostic » indique maintenant la version de WebView2.",
          "es": "La información de diagnóstico que se copia incluye ahora la versión de WebView2.",
          "ru": "В копируемых диагностических данных теперь указана версия WebView2."
        },
        {
          "en": "Checked in WebView2 109 and in a recent version with sample items, not with the game: tell us if a background is still missing.",
          "fr": "Vérifié dans WebView2 109 et dans une version récente avec des objets d’exemple, pas avec le jeu : signalez-le si un fond manque encore.",
          "es": "Comprobado en WebView2 109 y en una versión reciente con objetos de ejemplo, no con el juego: avise si todavía falta un fondo.",
          "ru": "Проверено в WebView2 109 и в новой версии на примерах предметов, но не с игрой: сообщите, если фон всё ещё где-то пропадает."
        }
      ]
    }
  ]
},
{
  "version": "0.3.43",
  "kind": "fixes",
  "title": {
    "en": "The gear comparison opens again",
    "fr": "La comparaison d'équipement s'ouvre de nouveau",
    "es": "La comparación de equipo vuelve a abrirse",
    "ru": "Сравнение экипировки снова открывается"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Fixed: with the “Compare with my gear” shortcut, the item opened without the comparison when it wasn't already on screen.",
          "fr": "Corrigé : avec le raccourci « Comparer avec mon équipement », l'objet s'ouvrait sans la comparaison quand il n'était pas déjà affiché.",
          "es": "Corregido: con el atajo «Comparar con mi equipo», el objeto se abría sin la comparación cuando no estaba ya en pantalla.",
          "ru": "Исправлено: по сочетанию клавиш «Сравнить с моей экипировкой» предмет открывался без сравнения, если он ещё не был показан."
        },
        {
          "en": "Checked by automatic tests, not yet in the game: tell us if the comparison still doesn't open.",
          "fr": "Vérifié par des tests automatiques, pas encore en jeu : signalez-le si la comparaison ne s'ouvre toujours pas.",
          "es": "Comprobado con pruebas automáticas, aún no en el juego: avise si la comparación sigue sin abrirse.",
          "ru": "Проверено автоматическими тестами, но ещё не в игре: сообщите, если сравнение по-прежнему не открывается."
        }
      ]
    }
  ]
},
{
  "version": "0.3.42",
  "kind": "features",
  "title": {
    "en": "LazyPoe2 in Russian",
    "fr": "LazyPoe2 en russe",
    "es": "LazyPoe2 en ruso",
    "ru": "LazyPoe2 на русском"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New language: Russian. Choose it yourself in Options → Language and window → Language: it is never picked automatically.",
          "fr": "Nouvelle langue : le russe. Choisissez-le vous-même dans Options → Langue et fenêtre → Langue : il n'est jamais sélectionné automatiquement.",
          "es": "Nuevo idioma: el ruso. Elíjalo usted mismo en Opciones → Idioma y ventana → Idioma: nunca se selecciona automáticamente.",
          "ru": "Новый язык: русский. Выберите его сами: Настройки → Язык и окно → Язык. Автоматически он не включается."
        },
        {
          "en": "Items copied from a game in Russian are read: price check, Advanced Trading, crafting, map check and comparison, with the game's own names.",
          "fr": "Les objets copiés depuis un jeu en russe sont lus : prix, Échange avancé, artisanat, vérification des cartes et comparaison, avec les noms du jeu.",
          "es": "Se leen los objetos copiados de un juego en ruso: precios, Comercio avanzado, fabricación, revisión de mapas y comparación, con los nombres del juego.",
          "ru": "Предметы, скопированные из игры на русском, распознаются: проверка цены, расширенная торговля, крафт, проверка карт и сравнение, с названиями из самой игры."
        },
        {
          "en": "Russian hasn't been reviewed by a native speaker, nor tried with the game running in Russian: corrections are welcome. With the game in Russian, the screen read (Alt + B by default) can't read modifiers or rune names yet, nor can LazyPoe2 read the time given by /played.",
          "fr": "Le russe n'a pas été relu par une personne russophone, ni essayé avec le jeu lancé en russe : les corrections sont bienvenues. Avec le jeu en russe, la lecture d'écran (Alt + B par défaut) ne lit pas encore les modificateurs ni les noms de runes, et LazyPoe2 ne lit pas le temps donné par /played.",
          "es": "El ruso no ha sido revisado por una persona nativa ni probado con el juego en ruso: se agradecen las correcciones. Con el juego en ruso, la lectura de pantalla (Alt + B por defecto) aún no lee los modificadores ni los nombres de runas, y LazyPoe2 no lee el tiempo que da /played.",
          "ru": "Русский перевод не проверен носителем языка и не испытан с запущенной русской версией игры: исправления приветствуются. Если игра на русском, чтение экрана (по умолчанию Alt + B) пока не распознаёт свойства и названия рун, а LazyPoe2 не читает время из /played."
        },
        {
          "en": "Screen read (Alt + B) with the game in French or Spanish: the tiers at the Well of Souls and the prices of the Runeshape tome, as in English. A doubtful line gets no tier or price.",
          "fr": "Lecture d'écran (Alt + B) avec le jeu en français ou en espagnol : les tiers au Puits des âmes et les prix du tome Runeshape, comme en anglais. Une ligne douteuse n'a ni tier ni prix.",
          "es": "Lectura de pantalla (Alt + B) con el juego en francés o en español: los grados en el Pozo de las almas y los precios del tomo Runeshape, como en inglés. Una línea dudosa no recibe grado ni precio.",
          "ru": "Чтение экрана (Alt + B), если игра на французском или испанском: тиры у Колодца душ и цены в томе рунотворческих узоров, как на английском. Сомнительная строка остаётся без тира и цены."
        },
        {
          "en": "This hasn't been tried yet at a real Well of Souls or Runeshape tome in French or Spanish: tell us if a line is wrong or missing.",
          "fr": "Cela n'a pas encore été essayé devant un vrai Puits des âmes ou un vrai tome Runeshape en français ou en espagnol : signalez une ligne fausse ou manquante.",
          "es": "Aún no se ha probado ante un Pozo de las almas ni un tomo Runeshape reales en francés o en español: avise si una línea es incorrecta o falta.",
          "ru": "Это ещё не проверялось у настоящего Колодца душ или тома рунотворческих узоров на французском или испанском: сообщите, если строка неверна или отсутствует."
        },
        {
          "en": "Skills granted by items: 217 Spanish names are now recognised in searches, and two recent ones in French (Kinetic Overload, Stormhunt).",
          "fr": "Compétences accordées par les objets : 217 noms espagnols sont maintenant reconnus dans les recherches, et deux récents en français (Kinetic Overload, Stormhunt).",
          "es": "Habilidades otorgadas por objetos: las búsquedas reconocen ahora 217 nombres en español y dos recientes en francés (Kinetic Overload, Stormhunt).",
          "ru": "Умения, которые дают предметы: в поиске теперь распознаются 217 испанских названий и два недавних французских (Kinetic Overload, Stormhunt)."
        },
        {
          "en": "Patch 1.0.1 data now comes from the game files themselves: seven more Runemastered bases, six more Prospero's Coins, and corrected values on two Coins.",
          "fr": "Les données du patch 1.0.1 viennent maintenant des fichiers du jeu eux-mêmes : sept bases runomaîtrisées et six Prospero's Coins en plus, et des valeurs corrigées sur deux autres Coins.",
          "es": "Los datos del parche 1.0.1 vienen ahora de los propios archivos del juego: siete bases perfeccionadas con runas y seis Monedas de Prospero más, y valores corregidos en dos Monedas.",
          "ru": "Данные обновления 1.0.1 теперь взяты из самих файлов игры: ещё семь рунномастерских основ и шесть Монет Просперо, исправлены значения двух Монет."
        }
      ]
    }
  ]
},
{
  "version": "0.3.41",
  "kind": "features",
  "title": {
    "en": "Ready for patch 1.0.1",
    "fr": "Prêt pour le patch 1.0.1",
    "es": "Listo para el parche 1.0.1"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Patch 1.0.1 data: new values and chances on rings and amulets, new bases, essences and Runeforging recipes, reforging modifiers, instilling recipes, and new items in price searches.",
          "fr": "Données du patch 1.0.1 : nouvelles valeurs et chances sur les anneaux et amulettes, nouvelles bases, essences et recettes de Runeforging, modificateurs de reforgeage, recettes d'instillation, et nouveaux objets dans les recherches de prix.",
          "es": "Datos del parche 1.0.1: nuevos valores y probabilidades en anillos y amuletos, nuevas bases, esencias y recetas de Runeforging, modificadores de reforja, recetas de instilación y nuevos objetos en las búsquedas de precios."
        },
        {
          "en": "An item found before the patch keeps its tier. A chance marked “≈” is approximate: GGG only gives rounded figures. What has no known rule yet is said so.",
          "fr": "Un objet trouvé avant le patch garde son tier. Une chance marquée « ≈ » est approximative : GGG ne donne que des chiffres arrondis. Ce dont les règles ne sont pas encore connues est signalé.",
          "es": "Un objeto encontrado antes del parche conserva su grado. Una probabilidad marcada con «≈» es aproximada: GGG solo da cifras redondeadas. Se indica lo que aún no tiene reglas conocidas."
        },
        {
          "en": "Wealth reads the game's Currency tab again: the patch had changed its look.",
          "fr": "Richesse lit de nouveau l'onglet de devises du jeu : le patch avait changé son apparence.",
          "es": "Riqueza vuelve a leer la pestaña de objetos monetarios del juego: el parche había cambiado su aspecto."
        },
        {
          "en": "New: the screen read (Alt + B by default) on the Currency tab shows the price of each stack in its cell, and the total. The free slots at the bottom aren't read.",
          "fr": "Nouveau : la lecture d'écran (Alt + B par défaut) sur l'onglet de devises affiche le prix de chaque pile dans sa case, et le total. Les emplacements libres du bas ne sont pas lus.",
          "es": "Nuevo: la lectura de pantalla (Alt + B por defecto) en la pestaña de objetos monetarios muestra el precio de cada pila en su casilla, y el total. Los huecos libres de abajo no se leen."
        },
        {
          "en": "This reading was checked in the game at 1440p only. At other sizes (1080p, 4K…), it hasn't been checked yet on real captures of the new tab: compare the counts with the game.",
          "fr": "Cette lecture a été vérifiée en jeu en 1440p seulement. Aux autres tailles (1080p, 4K…), elle ne l'a pas encore été sur de vraies captures du nouvel onglet : comparez les quantités avec le jeu.",
          "es": "Esta lectura solo se ha comprobado en el juego a 1440p. En otros tamaños (1080p, 4K…), aún no se ha comprobado con capturas reales de la nueva pestaña: compare las cantidades con el juego."
        }
      ]
    }
  ]
},
{
  "version": "0.3.40",
  "kind": "features",
  "title": {
    "en": "A quieter theme: Slate and gold",
    "fr": "Un thème plus sobre : Ardoise et or",
    "es": "Un tema más sobrio: Pizarra y oro"
  },
  "sections": [
    {
      "items": [
        {
          "en": "New theme, Slate and gold, for players who find Stained glass too colourful: dark slate with thin gold lines.",
          "fr": "Nouveau thème, Ardoise et or, pour ceux qui trouvent Vitrail trop coloré : ardoise sombre et fins liserés or.",
          "es": "Nuevo tema, Pizarra y oro, para quienes encuentran Vidriera demasiado colorido: pizarra oscura con finas líneas doradas."
        },
        {
          "en": "Choose it in Options → Language and window → Theme. Stained glass stays the default.",
          "fr": "À choisir dans Options → Langue et fenêtre → Thème. Vitrail reste le thème par défaut.",
          "es": "Se elige en Opciones → Idioma y ventana → Tema. Vidriera sigue siendo el tema predeterminado."
        }
      ]
    }
  ]
},
{
  "version": "0.3.39",
  "kind": "features",
  "title": sameEverywhere("NOW I HAVE A NEW SKIN HO-HO-HO"),
  "sections": [
    {
      "items": [
        {
          "en": "New look, Stained glass, for every window. What you ticked is lit, the rest stays calm over the game.",
          "fr": "Nouveau style, Vitrail, pour toutes les fenêtres. Ce que vous cochez s'éclaire, le reste est plus discret par-dessus le jeu.",
          "es": "Nuevo estilo, Vidriera, para todas las ventanas. Lo que marca se ilumina y el resto queda más discreto sobre el juego."
        },
        {
          "en": "Functions and shortcuts are unchanged.",
          "fr": "Les fonctions et les raccourcis ne changent pas.",
          "es": "Las funciones y los atajos no cambian."
        },
        {
          "en": "The colours you chose are kept. One too dark to read is shown lighter, without changing your setting.",
          "fr": "Les couleurs que vous avez choisies sont gardées. Une couleur trop sombre pour être lue est affichée plus claire, sans changer votre réglage.",
          "es": "Los colores que eligió se conservan. Un color demasiado oscuro para leerse se muestra más claro, sin cambiar su ajuste."
        },
        {
          "en": "If you still had the former default theme, it changes once to Stained glass. Amethyst and gold, and Minimal, stay available in Options → Language and window.",
          "fr": "Si vous aviez encore l'ancien thème par défaut, il passe une seule fois à Vitrail. Améthyste et or, et Minimal, restent disponibles dans Options → Langue et fenêtre.",
          "es": "Si aún tenía el tema predeterminado anterior, pasa una sola vez a Vidriera. Amatista y oro, y Minimal, siguen disponibles en Opciones → Idioma y ventana."
        },
        {
          "en": "Easier to read: tiers, ticks and states are never told by colour alone, and the element reached with the keyboard is outlined.",
          "fr": "Plus lisible : les tiers, les cases et les états ne dépendent jamais de la seule couleur, et l'élément atteint au clavier est entouré.",
          "es": "Más fácil de leer: los tiers, las casillas y los estados nunca dependen solo del color, y el elemento alcanzado con el teclado aparece enmarcado."
        },
        {
          "en": "New font made for easy reading, Atkinson Hyperlegible Next. It comes with the application, nothing is downloaded.",
          "fr": "Nouvelle police conçue pour être facile à lire, Atkinson Hyperlegible Next. Elle est fournie avec l'application, rien n'est téléchargé.",
          "es": "Nueva fuente pensada para leer con facilidad, Atkinson Hyperlegible Next. Viene con la aplicación, no se descarga nada."
        }
      ]
    }
  ]
},
{
  "version": "0.3.38",
  "kind": "features",
  "title": {
    "en": "Wealth in 4K, to test",
    "fr": "Richesse en 4K, à tester",
    "es": "Riqueza en 4K, para probar"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Wealth: Refresh now works in 4K, 16:9 or ultrawide, and in any game window from 1080 to 2880 px high. Before, only 1080 and 1440 were accepted. Nothing changes at 1080 and 1440.",
          "fr": "Richesse : Actualiser marche maintenant en 4K, 16:9 ou ultralarge, et dans toute fenêtre de jeu de 1080 à 2880 px de haut. Avant, seuls 1080 et 1440 étaient acceptés. Rien ne change en 1080 et en 1440.",
          "es": "Riqueza: Actualizar funciona ahora en 4K, 16:9 o ultrapanorámico, y en cualquier ventana del juego de 1080 a 2880 px de alto. Antes solo se admitían 1080 y 1440. Nada cambia en 1080 y 1440."
        }
      ]
    },
    {
      "heading": {
        "en": "To test, with your feedback on Discord",
        "fr": "À tester, avec vos retours sur Discord",
        "es": "Para probar, con sus comentarios en Discord"
      },
      "items": [
        {
          "en": "Reading at these new sizes is still being tested: compare the counts with the game.",
          "fr": "La lecture à ces nouvelles tailles est encore en test : comparez les quantités avec le jeu.",
          "es": "La lectura a estos nuevos tamaños sigue en pruebas: compare las cantidades con el juego."
        },
        {
          "en": "If a count is wrong, report it on Discord with two screenshots: the full game screen with the Currency tab open (PNG, not resized or cropped), and LazyPoe2's result showing the error. Also give your screen resolution and whether HDR is on. Hide the names, not the numbers.",
          "fr": "Si une quantité est fausse, signalez-la sur Discord avec deux captures : l'écran du jeu en entier avec l'onglet de devises ouvert (PNG, ni redimensionné ni recadré), et le résultat de LazyPoe2 qui montre l'erreur. Donnez aussi la résolution de votre écran et dites si le HDR est activé. Cachez les noms, pas les nombres.",
          "es": "Si una cantidad es errónea, comuníquelo en Discord con dos capturas: la pantalla completa del juego con la pestaña de objetos monetarios abierta (PNG, sin redimensionar ni recortar) y el resultado de LazyPoe2 que muestra el error. Indique también la resolución de su pantalla y si el HDR está activado. Oculte los nombres, no los números."
        },
        {
          "en": "Unreadable counters are left out of the total, so it can be too low. “Unreadable” (“Unknown” in the list) is not a wrong count. At these new sizes, empty slots are shown as unreadable too.",
          "fr": "Les compteurs illisibles ne sont pas dans le total, qui peut donc être trop bas. « Illisible » (« Inconnu » dans la liste) n'est pas une quantité fausse. À ces nouvelles tailles, les emplacements vides sont aussi affichés comme illisibles.",
          "es": "Los contadores ilegibles no entran en el total, que por eso puede ser demasiado bajo. «Ilegible» («Desconocida» en la lista) no es una cantidad errónea. A estos nuevos tamaños, los huecos vacíos también aparecen como ilegibles."
        },
        {
          "en": "You take the screenshots: LazyPoe2 sends and saves none.",
          "fr": "C'est vous qui faites les captures : LazyPoe2 n'en envoie et n'en enregistre aucune.",
          "es": "Las capturas las hace usted: LazyPoe2 no envía ni guarda ninguna."
        }
      ],
      "discord": true
    }
  ]
},
{
  "version": "0.3.37",
  "kind": "fixes",
  "title": {
    "en": "Right tiers at the Well of Souls, windows that stay open",
    "fr": "Les bons tiers au Puits des âmes, des fenêtres qui restent ouvertes",
    "es": "Los grados correctos en el Pozo de las almas y ventanas que no se cierran"
  },
  "sections": [
    {
      "items": [
        {
          "en": "At the Well of Souls, the tiers shown on screen are now those of the item you are revealing. They could be those of another kind of item: evasion boots showed the tiers of a shield.",
          "fr": "Au Puits des âmes, les tiers affichés à l'écran sont maintenant ceux de l'objet que vous révélez. Ils pouvaient être ceux d'un autre type d'objet : des bottes d'évasion affichaient les tiers d'un bouclier.",
          "es": "En el Pozo de las almas, los grados que se muestran en pantalla son ahora los del objeto que usted revela. Podían ser los de otro tipo de objeto: unas botas de evasión mostraban los grados de un escudo."
        },
        {
          "en": "The item is named above the tiers. If LazyPoe2 doesn't recognise it, it no longer shows a doubtful tier: a message says what to do, with your own shortcuts.",
          "fr": "L'objet est nommé au-dessus des tiers. Si LazyPoe2 ne le reconnaît pas, il n'affiche plus de tier douteux : un message dit quoi faire, avec vos propres raccourcis.",
          "es": "El objeto aparece nombrado encima de los grados. Si LazyPoe2 no lo reconoce, ya no muestra un grado dudoso: un mensaje dice qué hacer, con sus propios atajos."
        },
        {
          "en": "Items copied from a French or Spanish game: the tiers of a modifier are now those of the item's own base.",
          "fr": "Objets copiés depuis un jeu en français ou en espagnol : les tiers d'un modificateur sont maintenant ceux de la base de l'objet.",
          "es": "Objetos copiados desde un juego en francés o en español: los grados de un modificador son ahora los de la base del objeto."
        },
        {
          "en": "Advanced Trading and Advanced Crafting no longer close by themselves when you search, pick something, use a list or move the mouse away. A click in the game, Alt-Tab, the close shortcut and the × still close them. The price check and the mod check are protected too, except that the mod check still closes when you move the mouse away.",
          "fr": "L'Échange avancé et l'Artisanat avancé ne se ferment plus tout seuls quand vous cherchez, choisissez un élément, utilisez une liste ou éloignez la souris. Un clic dans le jeu, Alt-Tab, le raccourci de fermeture et la croix × les ferment toujours. La recherche de prix et l'analyse des mods sont protégées aussi, mais l'analyse des mods se ferme toujours quand vous éloignez la souris.",
          "es": "El Comercio avanzado y la Fabricación avanzada ya no se cierran solos cuando busca, elige algo, usa una lista o aleja el ratón. Un clic en el juego, Alt-Tab, el atajo de cierre y la × los siguen cerrando. La consulta de precio y la revisión de mods también están protegidas, pero la revisión de mods se sigue cerrando al alejar el ratón."
        },
        {
          "en": "Copy the same item again, and Advanced Trading and Advanced Crafting show your search, its results and your steps as you left them, until LazyPoe2 restarts.",
          "fr": "Copiez de nouveau le même objet : l'Échange avancé et l'Artisanat avancé retrouvent votre recherche, ses résultats et vos étapes, jusqu'au redémarrage de LazyPoe2.",
          "es": "Copie de nuevo el mismo objeto: el Comercio avanzado y la Fabricación avanzada recuperan su búsqueda, sus resultados y sus pasos, hasta que LazyPoe2 se reinicie."
        }
      ]
    }
  ]
},
{
  "version": "0.3.36",
  "kind": "features",
  "title": {
    "en": "Price searches without hidden filters, and guided crafting",
    "fr": "Des recherches de prix sans filtre caché, et un artisanat guidé",
    "es": "Búsquedas de precio sin filtros ocultos y fabricación guiada"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Price searches no longer leave out any item because of its state: Corrupted, Mirrored, Sanctified and Fractured all start on “With or without”, gems included. To filter, choose Yes or No in the lists of the price check or of Advanced Trading, then search again.",
          "fr": "Les recherches de prix n'écartent plus aucun objet à cause de son état : corrompu, reflété, sanctifié et fracturé partent tous sur « Avec ou sans », gemmes comprises. Pour filtrer, choisissez Oui ou Non dans les listes de la recherche de prix ou de l'Échange avancé, puis relancez la recherche.",
          "es": "Las búsquedas de precio ya no excluyen ningún objeto por su estado: corrupto, reflejado, santificado y fracturado empiezan todos en «Con o sin», gemas incluidas. Para filtrar, elija Sí o No en las listas de la consulta de precio o del Comercio avanzado y vuelva a buscar."
        },
        {
          "en": "New and experimental: Method 1, in Advanced Crafting. Choose the modifiers you want, and LazyPoe2 tells you the next step, why, its known cost and what to do if it fails. It follows a players' chart: no result is promised, and nothing is done in the game.",
          "fr": "Nouveau et expérimental : la Méthode 1, dans l'Artisanat avancé. Choisissez les modificateurs voulus, et LazyPoe2 vous dit la prochaine étape, pourquoi, son coût connu et quoi faire si elle échoue. Elle suit un schéma de joueurs : aucun résultat n'est promis, et rien n'est fait dans le jeu.",
          "es": "Nuevo y experimental: el Método 1, en la Fabricación avanzada. Elija los modificadores que quiere y LazyPoe2 le dice el siguiente paso, por qué, su coste conocido y qué hacer si falla. Sigue un esquema de jugadores: no se promete ningún resultado y no se hace nada en el juego."
        },
        {
          "en": "Travel to a seller's hideout, removed in 0.3.35, is back as an option, off by default. It uses a part of GGG's site that GGG hasn't documented for other apps, and your account can be sanctioned. Read the warning in Options → Price check before turning it on.",
          "fr": "Le voyage au repaire d'un vendeur, retiré dans la 0.3.35, revient en option, désactivé par défaut. Il utilise une partie du site de GGG que GGG n'a pas documentée pour les autres applications, et votre compte peut être sanctionné. Lisez l'avertissement dans Options → Prix (site d'échange) avant de l'activer.",
          "es": "El viaje a la guarida de un vendedor, eliminado en la 0.3.35, vuelve como opción, desactivado por defecto. Usa una parte del sitio de GGG que GGG no ha documentado para otras aplicaciones, y su cuenta puede ser sancionada. Lea la advertencia en Opciones → Consulta de precio antes de activarlo."
        },
        {
          "en": "Price check: enchantments, instilled passive skills and sockets have their own rows. They are unticked at first: tick one to search for it.",
          "fr": "Recherche de prix : les enchantements, les talents passifs instillés et les châsses ont leurs propres lignes. Elles sont décochées au départ : cochez-en une pour la chercher.",
          "es": "Consulta de precio: los encantamientos, las habilidades pasivas instiladas y los engarces tienen sus propias filas. Empiezan sin marcar: marque una para buscarla."
        },
        {
          "en": "The crafting simulation goes further: Fluxes to the end, a socketed augment replaced by another, more Vaal Orb results, and defences and physical damage recalculated after a quality change.",
          "fr": "La simulation d'artisanat va plus loin : les Flux jusqu'au bout, une amélioration enchâssée remplacée par une autre, plus de résultats de l'Orbe vaal, et les défenses et dégâts physiques recalculés après un changement de qualité.",
          "es": "La simulación de fabricación llega más lejos: los Flujos hasta el final, una mejora engarzada reemplazada por otra, más resultados del Orbe vaal, y las defensas y el daño físico recalculados tras un cambio de calidad."
        },
        {
          "en": "Crafting rules corrected: opposite omens can't be active together, an omen that would do nothing is greyed out with the reason, and a step that can't work is refused with the reason. What isn't established is said.",
          "fr": "Règles d'artisanat corrigées : deux présages opposés ne peuvent plus être actifs ensemble, un présage sans effet est grisé avec la raison, et une étape impossible est refusée avec la raison. Ce qui n'est pas établi est dit.",
          "es": "Reglas de fabricación corregidas: dos augurios opuestos ya no pueden estar activos a la vez, un augurio sin efecto aparece en gris con el motivo, y un paso imposible se rechaza con el motivo. Lo que no está establecido se indica."
        },
        {
          "en": "Bulk exchange offers are sorted by price in every currency poe.ninja knows. When a poe.ninja category doesn't answer, the other prices still show.",
          "fr": "Les offres de l'échange en gros sont triées par prix dans toutes les monnaies connues de poe.ninja. Quand une catégorie de poe.ninja ne répond pas, les autres prix s'affichent quand même.",
          "es": "Las ofertas del intercambio masivo se ordenan por precio en todas las monedas que conoce poe.ninja. Cuando una categoría de poe.ninja no responde, los demás precios se siguen mostrando."
        },
        {
          "en": "Items copied from a French or Spanish game: stack sizes, granted skills and the maximum quality are now read.",
          "fr": "Objets copiés depuis un jeu en français ou en espagnol : la taille des piles, les compétences accordées et la qualité maximale sont maintenant lues.",
          "es": "Objetos copiados desde un juego en francés o en español: ahora se leen el tamaño de las pilas, las habilidades otorgadas y la calidad máxima."
        },
        {
          "en": "The options now describe the /hideout and Send /played commands correctly: one press or click sends one command, once. They stay off by default.",
          "fr": "Les options décrivent maintenant correctement les commandes /hideout et Envoyer /played : un appui ou un clic envoie une commande, une seule fois. Elles restent désactivées par défaut.",
          "es": "Las opciones describen ahora correctamente los comandos /hideout y Enviar /played: una pulsación o un clic envía un comando, una sola vez. Siguen desactivados por defecto."
        },
        {
          "en": "The main window and Options → About show GGG's notice: “This product isn't affiliated with or endorsed by Grinding Gear Games in any way.”",
          "fr": "La fenêtre principale et Options → À propos affichent la mention demandée par GGG : ce produit n'est ni affilié à Grinding Gear Games, ni approuvé par eux, de quelque manière que ce soit.",
          "es": "La ventana principal y Opciones → Acerca de muestran el aviso que pide GGG: este producto no está afiliado a Grinding Gear Games ni respaldado por ellos de ninguna manera."
        }
      ]
    }
  ]
},
{
  "version": "0.3.35",
  "kind": "fixes",
  "title": {
    "en": "Travel to a seller's hideout removed",
    "fr": "Voyage au repaire d'un vendeur retiré",
    "es": "Viaje a la guarida de un vendedor eliminado"
  },
  "sections": [
    {
      "items": [
        {
          "en": "The button that took you to a seller's hideout, in the price check, the exchange sellers and Advanced Trading, is removed: GGG's rules don't allow it. Please update.",
          "fr": "Le bouton qui vous emmenait au repaire d'un vendeur, dans la vérification de prix, la liste des vendeurs de l'échange et l'Échange avancé, est retiré : les règles de GGG ne l'autorisent pas. Merci de mettre à jour.",
          "es": "El botón que lo llevaba a la guarida de un vendedor, en la consulta de precio, la lista de vendedores del intercambio y el Comercio avanzado, se ha eliminado: las reglas de GGG no lo permiten. Actualice, por favor."
        },
        {
          "en": "The trade-site login in the options only served that button: it is removed too. The one saved by an older version is deleted from your PC when LazyPoe2 starts.",
          "fr": "La connexion au site d'échange, dans les options, ne servait qu'à ce bouton : elle est retirée aussi. Celle enregistrée par une ancienne version est supprimée de votre PC au démarrage de LazyPoe2.",
          "es": "La sesión del sitio de comercio, en las opciones, solo servía para ese botón: también se ha eliminado. La que guardó una versión anterior se borra de su PC al iniciar LazyPoe2."
        }
      ]
    }
  ]
},
{
  "version": "0.3.34",
  "kind": "features",
  "title": {
    "en": "Amulet instilling in Advanced Crafting",
    "fr": "Instiller les amulettes dans l'Artisanat avancé",
    "es": "Instilar amuletos en la Fabricación avanzada"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Instil an amulet in Advanced Crafting: search a passive skill by name or effect, and see its three Liquid Emotions, their order and the total price. Or place the emotions and see what they give: 960 passive skills, from GGG's own data.",
          "fr": "Instillez une amulette dans l'Artisanat avancé : cherchez un talent passif par nom ou par effet, et voyez ses trois émotions liquides, leur ordre et le prix total. Ou placez les émotions et voyez ce qu'elles donnent : 960 talents passifs, d'après les données officielles de GGG.",
          "es": "Instile un amuleto en la Fabricación avanzada: busque una habilidad pasiva por nombre o efecto y vea sus tres emociones líquidas, su orden y el precio total. O coloque las emociones y vea qué dan: 960 habilidades pasivas, según los datos oficiales de GGG."
        },
        {
          "en": "The passive skill already on the amulet is read, then replaced in the simulation. No official text confirms that rule, nor says whether a Corrupted amulet can be instilled: LazyPoe2 tells you so.",
          "fr": "Le talent passif déjà présent sur l'amulette est lu, puis remplacé dans la simulation. Aucun texte officiel ne confirme cette règle, ni ne dit si une amulette corrompue peut être instillée : LazyPoe2 vous le signale.",
          "es": "La habilidad pasiva que ya tiene el amuleto se lee y luego se reemplaza en la simulación. Ningún texto oficial confirma esa regla ni dice si un amuleto corrupto se puede instilar: LazyPoe2 se lo indica."
        }
      ]
    }
  ]
},
{
  "version": "0.3.33",
  "kind": "features",
  "title": {
    "en": "Advanced Crafting, Advanced Trading, and saves for both",
    "fr": "Artisanat avancé, Échange avancé, et des sauvegardes pour les deux",
    "es": "Fabricación avanzada, Comercio avanzado y guardado para ambos"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Advanced Crafting: every crafting method, sorted by family, with a search. For your item it says what works and why, the possible results, the omens that change them and the price. Open it with the hammer on an item or in its price check.",
          "fr": "Artisanat avancé : toutes les méthodes d'artisanat, rangées par famille, avec une recherche. Pour votre objet, il dit ce qui marche et pourquoi, les résultats possibles, les présages qui les changent et le prix. Ouvrez-le avec le marteau, sur un objet ou dans sa recherche de prix.",
          "es": "Fabricación avanzada: todos los métodos de fabricación, ordenados por familia, con un buscador. Para su objeto dice qué funciona y por qué, los resultados posibles, los augurios que los cambian y el precio. Ábrala con el martillo, en un objeto o en su búsqueda de precio."
        },
        {
          "en": "Chain the steps on a copy of the item: click the modifier to remove, choose the result, undo, and see the total cost. It is a simulation: nothing is done in the game, you choose the result yourself, and some methods or results can't be simulated. LazyPoe2 then says so.",
          "fr": "Enchaînez les étapes sur une copie de l'objet : cliquez sur le modificateur à retirer, choisissez le résultat, annulez, et voyez le coût total. C'est une simulation : rien n'est fait dans le jeu, vous choisissez vous-même le résultat, et certaines méthodes ou certains résultats ne peuvent pas être simulés. LazyPoe2 le dit alors.",
          "es": "Encadene los pasos en una copia del objeto: haga clic en el modificador que se elimina, elija el resultado, deshaga y vea el coste total. Es una simulación: no se hace nada en el juego, usted mismo elige el resultado, y algunos métodos o resultados no se pueden simular. LazyPoe2 lo indica entonces."
        },
        {
          "en": "Advanced Trading: the filters of the official trade site inside the overlay, with groups of modifiers, free prefixes and suffixes, many sort orders and the bulk exchange. It starts from your item or empty, and searches only when you press Search.",
          "fr": "Échange avancé : les filtres du site d'échange officiel dans l'overlay, avec les groupes de modificateurs, les préfixes et suffixes libres, de nombreux tris et l'échange en gros. Il part de votre objet ou de zéro, et ne cherche que quand vous appuyez sur Rechercher.",
          "es": "Comercio avanzado: los filtros del sitio de comercio oficial dentro del overlay, con grupos de modificadores, prefijos y sufijos libres, muchos órdenes y el intercambio masivo. Empieza desde su objeto o vacío, y solo busca cuando pulsa Buscar."
        },
        {
          "en": "Live search and weighted sums need your login: they open on the official trade site, with the same search. Item and modifier names in Advanced Trading are in English for now.",
          "fr": "La recherche en direct et les sommes pondérées demandent votre connexion : elles s'ouvrent sur le site d'échange officiel, avec la même recherche. Les noms d'objets et de modificateurs de l'Échange avancé sont en anglais pour l'instant.",
          "es": "La búsqueda en vivo y las sumas ponderadas necesitan su sesión: se abren en el sitio de comercio oficial, con la misma búsqueda. Los nombres de objetos y modificadores del Comercio avanzado están en inglés por ahora."
        },
        {
          "en": "Save your crafts and your trades under a name, then open them again later, even without the item. You can rename, replace or delete them. They stay on your PC and go with the settings when you export them.",
          "fr": "Enregistrez vos artisanats et vos recherches sous un nom, puis rouvrez-les plus tard, même sans l'objet. Vous pouvez les renommer, les remplacer ou les supprimer. Ils restent sur votre PC et suivent les réglages quand vous les exportez.",
          "es": "Guarde sus fabricaciones y sus búsquedas con un nombre y ábralas de nuevo más tarde, incluso sin el objeto. Puede renombrarlas, reemplazarlas o eliminarlas. Se quedan en su PC y acompañan a los ajustes cuando los exporta."
        },
        {
          "en": "Two new shortcuts open Advanced Crafting and Advanced Trading directly. They have no key at first: choose yours in Options → Shortcuts.",
          "fr": "Deux nouveaux raccourcis ouvrent directement l'Artisanat avancé et l'Échange avancé. Ils n'ont pas de touche au départ : choisissez la vôtre dans Options → Raccourcis.",
          "es": "Dos atajos nuevos abren directamente la Fabricación avanzada y el Comercio avanzado. Al principio no tienen tecla: elija la suya en Opciones → Atajos."
        },
        {
          "en": "The Amethyst theme now colours its buttons too.",
          "fr": "Le thème Améthyste colore maintenant aussi ses boutons.",
          "es": "El tema Amatista ahora también colorea sus botones."
        },
        {
          "en": "The icons of Mirrors and of Greater and Perfect Orbs show in the prices again.",
          "fr": "Les icônes des Miroirs et des Orbes supérieurs et parfaits s'affichent de nouveau dans les prix.",
          "es": "Los iconos de los Espejos y de los Orbes mayores y perfectos vuelven a verse en los precios."
        }
      ]
    }
  ]
},
{
  "version": "0.3.32",
  "kind": "features",
  "title": {
    "en": "A close button everywhere, safer notes",
    "fr": "Une croix de fermeture partout, des notes mieux protégées",
    "es": "Una × para cerrar en todas partes y notas más seguras"
  },
  "sections": [
    {
      "items": [
        {
          "en": "A close button (×) is now at the top right of the in-game window in every view: item check, price check, currency exchange, map check and screen reading. It works whether the window is pinned or not, and closes only that window.",
          "fr": "Une croix (×) de fermeture est maintenant en haut à droite de la fenêtre en jeu, dans toutes les vues : analyse d'objet, prix, échange de devises, vérification de carte et lecture d'écran. Elle marche que la fenêtre soit épinglée ou non, et ne ferme que cette fenêtre.",
          "es": "Ahora hay una × para cerrar arriba a la derecha de la ventana en el juego, en todas las vistas: revisión de objeto, precio, intercambio de divisas, revisión de mapa y lectura de pantalla. Funciona con la ventana fijada o no, y solo cierra esa ventana."
        },
        {
          "en": "Notepad: deleting a note now asks for confirmation, so a note is no longer lost by a wrong click.",
          "fr": "Bloc-notes : supprimer une note demande maintenant une confirmation, pour ne plus en perdre une par un clic de trop.",
          "es": "Bloc de notas: eliminar una nota ahora pide confirmación, para no perderla por un clic de más."
        },
        {
          "en": "Screen notes stay on the right monitor when you use several.",
          "fr": "Les notes à l'écran restent sur le bon écran quand vous en utilisez plusieurs.",
          "es": "Las notas en pantalla se quedan en el monitor correcto si usa varios."
        },
        {
          "en": "Shortcuts now show and use the letter you really type, on AZERTY, QWERTZ and other keyboards. Your saved shortcuts are converted automatically. \"Reset shortcuts\" now includes the Notepad one.",
          "fr": "Les raccourcis affichent et utilisent maintenant la lettre que vous tapez vraiment, sur les claviers AZERTY, QWERTZ et autres. Vos raccourcis enregistrés sont convertis automatiquement. « Réinitialiser les raccourcis » inclut maintenant celui du Bloc-notes.",
          "es": "Los atajos ahora muestran y usan la letra que usted escribe de verdad, en teclados AZERTY, QWERTZ y otros. Sus atajos guardados se convierten automáticamente. «Restablecer atajos» ahora incluye el del Bloc de notas."
        },
        {
          "en": "Prices are never searched in the wrong league: if the current league isn't known yet, LazyPoe2 says so and asks poe.ninja again.",
          "fr": "Les prix ne sont plus jamais cherchés dans la mauvaise ligue : si la ligue actuelle n'est pas encore connue, LazyPoe2 le dit et redemande à poe.ninja.",
          "es": "Los precios ya no se buscan nunca en la liga equivocada: si la liga actual aún no se conoce, LazyPoe2 lo indica y vuelve a preguntar a poe.ninja."
        },
        {
          "en": "Prices and tiers read on screen disappear as soon as you press a key, click or scroll, and after 10 seconds at most. Press the shortcut again to read the page again.",
          "fr": "Les prix et les tiers lus à l'écran disparaissent dès que vous appuyez sur une touche, cliquez ou faites défiler, et au plus tard après 10 secondes. Appuyez de nouveau sur le raccourci pour relire la page.",
          "es": "Los precios y grados leídos en pantalla desaparecen en cuanto pulse una tecla, haga clic o use la rueda, y a los 10 segundos como máximo. Pulse de nuevo el atajo para volver a leer la página."
        },
        {
          "en": "Wealth keeps the last 200 readings of each league: a new league no longer erases the history of the others.",
          "fr": "Richesse garde les 200 dernières lectures de chaque ligue : une nouvelle ligue n'efface plus l'historique des autres.",
          "es": "Riqueza conserva las últimas 200 lecturas de cada liga: una liga nueva ya no borra el historial de las demás."
        }
      ]
    }
  ]
},
{
  "version": "0.3.31",
  "kind": "features",
  "title": {
    "en": "Clearer icons and note creation",
    "fr": "Icônes et création de notes améliorées",
    "es": "Iconos y creación de notas mejorados"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Lucide icons unify interface actions and navigation. Selected crafting currencies keep their green highlight in Amethyst.",
          "fr": "Les icônes Lucide harmonisent les actions et la navigation. Les devises de fabrication sélectionnées conservent leur surbrillance verte dans Améthyste.",
          "es": "Los iconos Lucide unifican las acciones y la navegación. Las divisas de fabricación seleccionadas conservan el resaltado verde en Amatista."
        },
        {
          "en": "Choose a note’s title, format, task priorities and screen style before saving. New notes start with transparent backgrounds; opacity remains directly accessible. Cancel discards unsaved changes. Existing notes keep their settings.",
          "fr": "Choisissez le titre, le format, les priorités des tâches et le style à l’écran avant de sauvegarder une note. Les nouvelles notes ont un fond transparent ; l’opacité reste directement accessible. Annuler abandonne les modifications non sauvegardées. Les notes existantes conservent leurs réglages.",
          "es": "Elija el título, el formato, las prioridades de las tareas y el estilo en pantalla antes de guardar una nota. Las notas nuevas tienen fondo transparente; la opacidad sigue accesible directamente. Cancelar descarta los cambios sin guardar. Las notas existentes conservan sus ajustes."
        },
        {
          "en": "Updated French and Spanish help for note creation. README screenshots retain their documented simulated-data provenance.",
          "fr": "Aide à la création de notes mise à jour en français et en espagnol. Les captures du README conservent leur provenance documentée avec des données simulées.",
          "es": "Ayuda de creación de notas actualizada en francés y español. Las capturas del README conservan su procedencia documentada con datos simulados."
        }
      ]
    }
  ]
},
{
  "version": "0.3.30",
  "kind": "features",
  "title": {
    "en": "Screen notes and Amethyst",
    "fr": "Notes à l’écran et Améthyste",
    "es": "Notas en pantalla y Amatista"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Screen notes: titles, text, bullets and tasks, custom styles, drag and resize while the main menu has focus; locked notes let clicks pass through. Double-click an unlocked note to edit it in Notepad.",
          "fr": "Notes à l’écran : titres, texte, listes et tâches, styles personnalisés, déplacement et redimensionnement lorsque le menu principal a le focus ; les notes verrouillées laissent passer les clics. Double-cliquez sur une note déverrouillée pour la modifier dans le Bloc-notes.",
          "es": "Notas en pantalla: títulos, texto, listas y tareas, estilos personalizados, movimiento y tamaño con el menú principal enfocado; las notas bloqueadas dejan pasar los clics. Haga doble clic en una nota desbloqueada para editarla en el Bloc de notas."
        },
        {
          "en": "Amethyst and gold is the default theme; Minimal remains available. Windows remember the selected theme from startup, and item title colors extend across the artwork.",
          "fr": "Améthyste et or devient le thème par défaut ; Minimal reste disponible. Les fenêtres reprennent le thème choisi dès le démarrage et les couleurs des titres couvrent toute la texture.",
          "es": "Amatista y oro es el tema por defecto; Minimal sigue disponible. Las ventanas recuerdan el tema desde el inicio y los colores de los títulos cubren toda la textura."
        },
        {
          "en": "Optional quit with Path of Exile 2, disabled by default, with a 10-second delay after the game closes.",
          "fr": "Fermeture facultative avec Path of Exile 2, désactivée par défaut, avec un délai de 10 secondes après la fermeture du jeu.",
          "es": "Cierre opcional con Path of Exile 2, desactivado por defecto, con una espera de 10 segundos tras cerrar el juego."
        },
        {
          "en": "Well of Souls modifier tiers remain available when the last checked item was an omen or currency. New interface texts are translated into French and Spanish.",
          "fr": "Les tiers des modificateurs du Puits des âmes restent disponibles lorsque le dernier objet vérifié était un présage ou une devise. Les nouveaux textes sont traduits en français et en espagnol.",
          "es": "Los niveles de modificadores del Pozo de las Almas siguen disponibles si el último objeto consultado era un presagio o una divisa. Los textos nuevos están traducidos al francés y al español."
        }
      ]
    }
  ]
},
{
  "version": "0.3.29",
  "kind": "features",
  "title": {
    "en": "Wealth, Notepad and Spanish",
    "fr": "Wealth, bloc-notes et espagnol",
    "es": "Wealth, bloc de notas y español"
  },
  "sections": [
    {
      "items": [
        {
          "en": "Wealth: manual Currency stash surveys, local history, sortable tables, totals in divines and divines per hour. Optional Send /played; no automatic game action.",
          "fr": "Wealth : relevés manuels de l’onglet de devises, historique local, tableaux triables, totaux en divines et divines par heure. Envoi /played facultatif ; aucune action automatique en jeu.",
          "es": "Wealth: consultas manuales de la pestaña de divisas, historial local, tablas ordenables, totales en divinas y divinas por hora. Envío /played opcional; ninguna acción automática en el juego."
        },
        {
          "en": "Notepad: local notes with exact copy, editing and deletion, an optional configurable shortcut and a poe.re link. No automatic regex execution or game input.",
          "fr": "Bloc-notes : notes locales avec copie exacte, modification et suppression, raccourci facultatif configurable et lien poe.re. Aucune exécution automatique de regex ni saisie en jeu.",
          "es": "Bloc de notas: notas locales con copia exacta, edición y eliminación, atajo opcional configurable y enlace a poe.re. Sin ejecución automática de regex ni entrada en el juego."
        },
        {
          "en": "Spanish interface and copied-item support, translated crafting choices and previews, and a flag language picker. Spanish has not had native-speaker review; names without an available translation may remain in English.",
          "fr": "Interface et objets copiés en espagnol, choix et aperçus d’artisanat traduits, et sélection de langue par drapeaux. L’espagnol n’a pas été relu par une personne native ; les noms sans traduction disponible peuvent rester en anglais.",
          "es": "Interfaz y objetos copiados en español, opciones y vistas previas de fabricación traducidas y selector de idioma con banderas. El español no ha sido revisado por una persona nativa; los nombres sin traducción disponible pueden seguir en inglés."
        },
        {
          "en": "Options remember their section, scroll and filters locally. Modifier rules are easier to read. Price-check payment currency stays visible, with an optional minimum item level. Relics are supported in price checks and excluded from gear and price scores by default; magic-item searches use the base name.",
          "fr": "Les options mémorisent localement section, défilement et filtres. Les règles de modificateurs sont plus lisibles. La devise de paiement reste visible, avec niveau d’objet minimum facultatif. Les reliques sont reconnues pour les prix et exclues par défaut des scores ; les recherches d’objets magiques utilisent le nom de base.",
          "es": "Las opciones recuerdan localmente la sección, el desplazamiento y los filtros. Las reglas de modificadores son más legibles. La divisa de pago queda visible, con nivel de objeto mínimo opcional. Las reliquias se admiten en consultas de precios y se excluyen de las puntuaciones por defecto; los objetos mágicos se buscan por su base."
        },
        {
          "en": "Stale overlay callbacks are rejected. The initial window focus request was removed. The user reported stability, but a definitive cause or fix for display flashing has not been proved. Wealth returns after a manual /played command settles.",
          "fr": "Les callbacks obsolètes de l’overlay sont rejetés. La demande de focus initial des fenêtres a été supprimée. L’utilisateur rapporte une stabilité observée, sans cause ni correction définitive du flash prouvée. Wealth revient après la commande /played manuelle.",
          "es": "Se rechazan callbacks obsoletos del overlay. Se eliminó la solicitud inicial de foco de las ventanas. El usuario ha observado estabilidad, pero no se ha demostrado una causa ni una solución definitiva para los destellos. Wealth vuelve tras finalizar el comando /played manual."
        }
      ]
    }
  ]
},
  {
    version: "0.3.28",
    kind: "features",
    title: { en: "Crafting previews, currency filters, a steadier overlay", fr: "Aperçus d'artisanat, filtres de devises, un overlay plus stable" },
    sections: [
      {
        heading: { en: "New", fr: "Nouveau" },
        items: [
          {
            en: "Crafting previews for alloys, liquid emotions, quality currencies, catalysts, sockets, augments, Flux and Runeforging, with their limits. Random results are never invented. Part of these new panels is in English only for now.",
            fr: "Aperçus d'artisanat pour les alliages, émotions liquides, devises de qualité, catalyseurs, châsses, augmentations, Flux et Runeforging, avec leurs limites. Les résultats aléatoires ne sont jamais inventés. Une partie de ces nouveaux panneaux est en anglais pour l'instant.",
          },
          {
            en: "Price check: choose the currency of the listings, or hide some currencies (Chance, for example).",
            fr: "Recherche de prix : choisissez la devise des annonces, ou masquez certaines devises (Chance, par exemple).",
          },
          {
            en: "Skill and support gems: a copied gem is searched as a gem, and a gem reward without a reliable price says so instead of showing a Rune's price.",
            fr: "Gemmes de compétence et de soutien : une gemme copiée est cherchée comme une gemme, et une récompense en gemme sans prix fiable l'indique au lieu d'afficher le prix d'une Rune.",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "The overlay closes when the game does, and can no longer come back late: this addresses the flickering or black screen.",
            fr: "L'overlay se ferme avec le jeu et ne peut plus réapparaître en retard : ceci traite le clignotement ou l'écran noir.",
          },
          {
            en: "Screen-read price labels go away when the page changes or the game loses focus. Reading again by itself is removed: press the shortcut for each read.",
            fr: "Les étiquettes de prix de la lecture d'écran disparaissent quand la page change ou que le jeu perd le focus. La relecture automatique est retirée : appuyez sur le raccourci à chaque lecture.",
          },
          {
            en: "The main window closes when you click outside it or return to the game, and stays out of the taskbar (the notification-area icon remains).",
            fr: "La fenêtre principale se ferme quand vous cliquez en dehors ou revenez au jeu, et n'apparaît plus dans la barre des tâches (l'icône de la zone de notification reste).",
          },
          {
            en: "Currency exchange: the offers returned are sorted by their real unit cost.",
            fr: "Échange de devises : les offres reçues sont triées selon leur coût unitaire réel.",
          },
          {
            en: "Instant Buyout listings are recognised correctly.",
            fr: "Les annonces en achat immédiat sont correctement reconnues.",
          },
          {
            en: "A missing price no longer counts as zero or hides the total, and prices from another league are no longer kept.",
            fr: "Un prix manquant ne compte plus pour zéro et ne masque plus le total, et les prix d'une autre ligue ne sont plus conservés.",
          },
          {
            en: "Discontinued omens are no longer offered for new crafts.",
            fr: "Les présages retirés du jeu ne sont plus proposés pour les nouveaux artisanats.",
          },
          {
            en: "A setting that can't be saved shows an error.",
            fr: "Un réglage qui ne peut pas être enregistré affiche une erreur.",
          },
        ],
      },
      {
        heading: { en: "A note from the developer", fr: "Un mot du développeur" },
        items: [
          {
            en: "The Spanish version was among the priorities for this release, along with other features. But a bug introduced by a GitHub PR (the screen flickering or going black) used up all my AI credits to fix, so they are postponed. In future I may keep developing solo and stop taking PRs, unless people donate: fixing the errors other people may introduce costs too many tokens. Thank you for your understanding and your support <3",
            fr: "La version espagnole faisait partie des priorités de cette version, tout comme d'autres fonctionnalités. Mais un bug introduit par une PR GitHub (l'écran qui clignote ou s'éteint) a consommé tous mes crédits d'IA pour le corriger : elles sont donc reportées. À l'avenir, je risque de continuer à développer en solo et de ne plus prendre de PR, sauf si des gens font des dons : corriger les erreurs que d'autres personnes peuvent introduire coûte trop de tokens. Merci pour votre compréhension et votre soutien <3",
          },
        ],
      },
      {
        heading: { en: "Thank you", fr: "Merci" },
        items: [
          {
            en: "Niou7, for the report about gem prices.",
            fr: "Niou7, pour le signalement sur le prix des gemmes.",
          },
          {
            en: "Far0n, for the report about Instant Buyout listings.",
            fr: "Far0n, pour le signalement sur les annonces en achat immédiat.",
          },
          {
            en: "shoko131 and NigelvanDuijvendijk, for the listing currency filters.",
            fr: "shoko131 et NigelvanDuijvendijk, pour les filtres de devises des annonces.",
          },
          {
            en: "thereallordgru, for reporting the order of the exchange offers.",
            fr: "thereallordgru, pour avoir signalé l'ordre des offres d'échange.",
          },
          {
            en: "mschoenbein, for the idea behind the price labels going away with the page.",
            fr: "mschoenbein, pour l'idée à l'origine de la disparition des étiquettes de prix avec la page.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.27",
    kind: "features",
    title: { en: "Clearer comparisons, options your way", fr: "Des comparaisons plus claires, des options à votre goût" },
    sections: [
      {
        heading: { en: "New", fr: "Nouveau" },
        items: [
          {
            en: "Compare with my gear: the effects gained, lost and changed are listed, and the totals show the detail of each resistance and of the elemental DPS (fire, cold, lightning).",
            fr: "Comparaison avec votre équipement : les effets gagnés, perdus et modifiés sont listés, et les totaux donnent le détail de chaque résistance et du DPS élémentaire (feu, froid, foudre).",
          },
          {
            en: "Options: choose which sections are shown with \"Customize sections\". Hidden sections keep working.",
            fr: "Options : choisissez les rubriques affichées avec « Personnaliser les rubriques ». Les rubriques masquées restent actives.",
          },
          {
            en: "Passives an item allocates (Distorted Amulet, anointments) are shown, and the Distorted Amulet's can be searched in the price check.",
            fr: "Les passifs alloués par un objet (Distorted Amulet, onctions) sont affichés, et ceux de la Distorted Amulet peuvent être cherchés dans la recherche de prix.",
          },
          {
            en: "Hover an underlined damage type in a modifier to read what it means.",
            fr: "Survolez un type de dégâts souligné dans un modificateur pour lire sa définition.",
          },
          {
            en: "The title bar shows the version: click it to read the release notes again.",
            fr: "La barre de titre affiche la version : cliquez dessus pour relire les nouveautés.",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "Shortcuts no longer stop responding until a restart.",
            fr: "Les raccourcis ne cessent plus de répondre jusqu'au redémarrage.",
          },
          {
            en: "Two settings changed at almost the same time no longer overwrite each other.",
            fr: "Deux réglages modifiés presque en même temps ne s'écrasent plus.",
          },
          {
            en: "Security: each window only has the permissions it uses, and the app only loads content from the sources it needs.",
            fr: "Sécurité : chaque fenêtre n'a que les permissions qu'elle utilise, et l'application ne charge que du contenu des sources dont elle a besoin.",
          },
        ],
      },
      {
        heading: { en: "Thank you", fr: "Merci" },
        items: [
          {
            en: "Thank you to our contributor FreeBarbie for reviewing the code! Four points from this review are addressed in this version: shortcuts that could stop responding until a restart, settings that could overwrite each other, separate permissions for each window, and a content security policy.",
            fr: "Merci à notre contributeur FreeBarbie pour sa relecture du code ! Quatre points de cette relecture sont traités dans cette version : des raccourcis qui pouvaient ne plus répondre jusqu'au redémarrage, des réglages qui pouvaient s'écraser entre eux, des permissions séparées pour chaque fenêtre et une politique de sécurité du contenu.",
          },
          {
            en: "A big thank you to KingDJoshy for contributing some Claude credits <3",
            fr: "Un grand merci à KingDJoshy pour avoir offert des crédits Claude <3",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.26",
    kind: "fixes",
    title: { en: "Price check fix", fr: "Correction de la recherche de prix" },
    sections: [
      {
        items: [
          {
            en: "Price check: checking a new item while the previous one's prices were still loading showed an error (\"reading 'listings'\") and searched nothing. The new item's search now replaces the running one, and late replies for the previous item are ignored.",
            fr: "Recherche de prix : vérifier un nouvel objet pendant que les prix du précédent chargeaient encore affichait une erreur (« reading 'listings' ») sans rien chercher. La recherche du nouvel objet remplace maintenant celle en cours, et les réponses en retard pour l'objet précédent sont ignorées.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.25",
    kind: "fixes",
    title: { en: "Safer profile imports and trade login", fr: "Import de profils et connexion au trade plus sûrs" },
    sections: [
      {
        items: [
          {
            en: "Importing a profiles file now only adds profiles: it can no longer change your trade-site login.",
            fr: "Importer un fichier de profils ajoute seulement des profils : il ne peut plus modifier votre connexion au site de trade.",
          },
          {
            en: "Trade-site login: a failed save keeps the login saved before, and removing it reports an error instead of failing silently.",
            fr: "Connexion au site de trade : un enregistrement qui échoue garde la connexion précédente, et sa suppression affiche une erreur au lieu d'échouer sans rien dire.",
          },
          {
            en: "The log file stays small during long sessions.",
            fr: "Le fichier journal reste petit pendant les longues sessions.",
          },
          {
            en: "Thanks to mschoenbein for these fixes.",
            fr: "Merci à mschoenbein pour ces corrections.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.24",
    kind: "features",
    title: { en: "Well of Souls tiers on screen, omen costs, rarity filter", fr: "Tiers du Puits des âmes à l'écran, coût des omens, filtre de rareté" },
    sections: [
      {
        items: [
          {
            en: "Well of Souls: press the screen read key to see the tier of each of the three options beside it on screen. No need to check the item first: LazyPoe2 reads its base on screen.",
            fr: "Puits des âmes : avec le raccourci de lecture d'écran, le tier de chacun des trois choix s'affiche à côté sur l'écran. Plus besoin de vérifier l'objet avant : LazyPoe2 lit sa base à l'écran.",
          },
          {
            en: "Unrevealed Desecrated modifier: with Abyssal bones picked, the item lists what the Well of Souls can offer in that slot.",
            fr: "Modificateur profané non révélé : avec les Os abyssaux sélectionnés, l'objet liste ce que le Puits des âmes peut proposer pour cet emplacement.",
          },
          {
            en: "Omens: each ticked omen shows its price, with the total cost of the currency and its omens.",
            fr: "Omens : chaque omen coché affiche son prix, avec le coût total de l'orbe et de ses omens.",
          },
          {
            en: "Screen read prices: the most expensive line of a list stands out (on or off, and its colour, in Options → Experimental).",
            fr: "Prix lus à l'écran : la ligne la plus chère d'une liste est mise en valeur (activable, couleur au choix dans Options → Experimental).",
          },
          {
            en: "Price check: a Rarity menu, as on the trade site. No rarity filter by default; an option can start from the item's own rarity.",
            fr: "Recherche de prix : un menu Rareté, comme sur le site de trade. Pas de filtre par défaut ; une option permet de partir de la rareté de l'objet.",
          },
          {
            en: "Tablets can be left out of the gear score and the price check, and are by default.",
            fr: "Les Tablettes peuvent être exclues du score d'équipement et de la recherche de prix, et le sont par défaut.",
          },
          {
            en: "Options: the search bar stays at the top while you scroll, and long pages scroll more smoothly.",
            fr: "Options : la barre de recherche reste en haut pendant le défilement, et les longues pages défilent plus vite.",
          },
          {
            en: "Fixed: the price check found nothing for some uniques (Sanguine Diviner); holding the shortcut key after a check no longer moves your character; the Abyssal lords' omens are hidden where they can't work.",
            fr: "Corrigé : la recherche de prix ne trouvait rien pour certains uniques (Sanguine Diviner) ; garder la touche du raccourci enfoncée ne fait plus bouger le personnage ; les omens des seigneurs abyssaux sont masqués là où ils ne marchent pas.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.23",
    kind: "fixes",
    title: { en: "Patch 1.0.0c: renamed reforging materials", fr: "Patch 1.0.0c : matériaux de reforge renommés" },
    sections: [
      {
        items: [
          {
            en: "Reforging shows the upgrading materials under their new names: Sanguar Resin (weapons), Sanguar Thread (armour and belts) and Sanguar Oil (jewellery), with their icons and prices.",
            fr: "Le reforgeage affiche les matériaux d'amélioration sous leurs nouveaux noms : Sanguar Resin (armes), Sanguar Thread (armures et ceintures) et Sanguar Oil (bijoux), avec leurs icônes et leurs prix.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.22",
    kind: "fixes",
    title: { en: "Coins left out in the price check", fr: "Pièces exclues dans le price check" },
    sections: [
      {
        items: [
          {
            en: "Prospero's Coins left out of the price check are no longer scored or dimmed there (the game names their type in the singular).",
            fr: "Les pièces de Prospero exclues du price check n'y sont plus notées ni grisées (le jeu nomme leur type au singulier).",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.21",
    kind: "features",
    title: { en: "Weapon sets, and fixes", fr: "Sets d'armes, et corrections" },
    sections: [
      {
        items: [
          {
            en: "My gear has the game's two weapon sets, a main hand and an off hand each. \"This is my gear…\" asks where you wear the item (weapons and rings).",
            fr: "Mon équipement a les deux sets d'armes du jeu, avec une main droite et une main gauche chacun. « C'est mon équipement… » demande où vous portez l'objet (armes et anneaux).",
          },
          {
            en: "Options → Item check → My saved gear: only the weapon set in use counts (swap it there, as in game), or both sets.",
            fr: "Options → Contrôle d'objet → Mon équipement enregistré : seul le set d'armes utilisé compte (changez-en là, comme en jeu), ou les deux sets.",
          },
          {
            en: "Coins (Prospero's Coin) can be left out of the gear score and the price check's colours, and are by default.",
            fr: "Les pièces (Pièce de Prospero) peuvent être exclues du score d'équipement et des couleurs du price check, et le sont par défaut.",
          },
          {
            en: "The overlay's \"possible mods are hidden\" line opens the options on that setting.",
            fr: "La ligne « mods possibles masqués » de l'overlay ouvre les options sur ce réglage.",
          },
          {
            en: "An item copied in game no longer closes the options in the main window, and the main window comes back unpinned after you close it.",
            fr: "Un objet copié en jeu ne ferme plus les options de la fenêtre principale, et celle-ci revient désépinglée après sa fermeture.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.20",
    kind: "features",
    title: { en: "Your total gear score, item types left out, two weapon slots", fr: "Score total, types d'objets exclus, deux emplacements d'arme" },
    sections: [
      {
        items: [
          {
            en: "Options → Item check → My saved gear shows each item's gear score and your total gear score.",
            fr: "Options → Contrôle d'objet → Mon équipement enregistré affiche le score de chaque objet et votre score d'équipement total.",
          },
          {
            en: "The gear score is an endgame feature: while levelling, almost everything shows as \"Bad gear\", which doesn't mean it is. The options now say so; turn it off while levelling if it gets in your way.",
            fr: "Le score d'équipement est une fonction de fin de jeu : pendant le leveling, presque tout est marqué « mauvais équipement », ce qui ne veut pas dire qu'il l'est. Les options le précisent désormais ; désactivez-le pendant le leveling s'il vous gêne.",
          },
          {
            en: "One-handed weapons have two gear slots, for dual wielding. An item you already saved says so, without Compare or Replace.",
            fr: "Les armes à une main ont deux emplacements, pour le double maniement. Un objet déjà enregistré l'indique, sans Comparer ni Remplacer.",
          },
          {
            en: "Choose which item types count: Options → Item check → Item types left out, one column for the gear score and one for the price check's colours (flasks and charms, for example). Uniques, charms and flasks are left out of both by default.",
            fr: "Choisissez quels types d'objets comptent : Options → Contrôle d'objet → Types d'objets exclus, une colonne pour le score d'équipement et une pour les couleurs du price check (les flacons et les charmes, par exemple). Les uniques, charmes et flacons sont exclus des deux par défaut.",
          },
          {
            en: "Tooltips no longer cover the line you hover in a small overlay: they shrink to fit beside it.",
            fr: "Les info-bulles ne recouvrent plus la ligne survolée dans un petit overlay : elles se réduisent pour tenir à côté.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.19",
    kind: "features",
    title: { en: "Gear score, and compare with your own gear", fr: "Score d'équipement, et comparaison avec votre équipement" },
    sections: [
      {
        heading: { en: "Gear score", fr: "Score d'équipement" },
        items: [
          {
            en: "Every item gets a gear score: each modifier's tier is worth points (100 for T1, 90 for T2, 80 for T3…), added up at the top of the item with a verdict: Bad, Good or Awesome gear.",
            fr: "Chaque objet a un score d'équipement : le tier de chaque modificateur vaut des points (100 pour T1, 90 pour T2, 80 pour T3…), additionnés en haut de l'objet avec un verdict : mauvais, bon ou excellent équipement.",
          },
          {
            en: "Change any modifier's points in Options → Item check, or by clicking its tier in the overlay (\"pts\", or each tier by hand; 0 to ignore it). The verdicts' names, colours and score ranges are yours to set too.",
            fr: "Changez les points de n'importe quel modificateur dans Options → Contrôle d'objet, ou en cliquant sur son tier dans l'overlay (« pts », ou chaque tier à la main ; 0 pour l'ignorer). Les noms, couleurs et plages de score des verdicts se règlent aussi.",
          },
          {
            en: "The price check scores every listing, in its verdict's colour: each verdict's listings can be highlighted, normal or dimmed. Open a listing to see each line's points.",
            fr: "Le price check note chaque annonce, dans la couleur de son verdict : les annonces de chaque verdict peuvent être surlignées, normales ou grisées. Dépliez une annonce pour voir les points de chaque ligne.",
          },
          {
            en: "The overlay's title bar or border can take the colour of the verdict, or of the item's most frequent tier mark (★ ⚠ ⛔).",
            fr: "La barre de titre ou la bordure de l'overlay peut prendre la couleur du verdict, ou de la marque de tier la plus fréquente de l'objet (★ ⚠ ⛔).",
          },
        ],
      },
      {
        heading: { en: "Compare with your gear", fr: "Comparer avec votre équipement" },
        items: [
          {
            en: "Copy your own item in game and click \"This is my gear\": other items of that slot get a Compare button, side by side with yours (gear score, defences, damage, totals). Rings have three slots.",
            fr: "Copiez votre propre objet en jeu et cliquez sur « C'est mon équipement » : les autres objets de cet emplacement ont un bouton Comparer, côte à côte avec le vôtre (score, défenses, dégâts, totaux). Les anneaux ont trois emplacements.",
          },
          {
            en: "Your gear is saved by hand only: reading what your character wears from the game would break GGG's rules. The saved items are listed in the options, each removable. An optional shortcut opens the comparison.",
            fr: "Votre équipement s'enregistre uniquement à la main : lire ce que porte votre personnage depuis le jeu enfreindrait les règles de GGG. Les objets enregistrés sont listés dans les options, chacun supprimable. Un raccourci optionnel ouvre la comparaison.",
          },
        ],
      },
      {
        heading: { en: "Also", fr: "Aussi" },
        items: [
          {
            en: "Uniques show their own modifiers instead of empty prefixes and suffixes.",
            fr: "Les uniques affichent leurs propres modificateurs au lieu de préfixes et suffixes vides.",
          },
          {
            en: "In the price check, hovering a modifier lists every tier of it, as in the item view.",
            fr: "Dans le price check, survoler un modificateur liste tous ses tiers, comme dans la fiche de l'objet.",
          },
          {
            en: "Options → Item check: \"Default points\" and \"Clear all\", each asking first.",
            fr: "Options → Contrôle d'objet : « Points par défaut » et « Tout effacer », chacun avec une confirmation.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.18",
    kind: "features",
    title: { en: "Find the author in game", fr: "Retrouver l'auteur en jeu" },
    sections: [
      {
        items: [
          {
            en: "Options → About shows the author's in-game name (CIDGENO#0748), with a button to copy it for a whisper or a friend request.",
            fr: "Options → À propos affiche le pseudo en jeu de l'auteur (CIDGENO#0748), avec un bouton pour le copier dans un message ou une demande d'ami.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.17",
    kind: "features",
    title: { en: "Prices that follow the page, a poe.ninja link", fr: "Des prix qui suivent la page, un lien poe.ninja" },
    sections: [
      {
        heading: { en: "Screen read (experimental)", fr: "Lecture d'écran (expérimentale)" },
        items: [
          {
            en: "The price labels follow the list: a new page (stash tab, tome) is read again by itself, every 2 s or as soon as it changes (Options → Experimental). A green \"OCR ON\" dot shows it running; everything stops once the list is closed.",
            fr: "Les étiquettes de prix suivent la liste : une nouvelle page (onglet du coffre, tome) est relue toute seule, toutes les 2 s ou dès qu'elle change (Options → Expérimental). Un point vert « OCR ON » montre qu'elle tourne ; tout s'arrête quand la liste est fermée.",
          },
          {
            en: "Uncut gems and fluxes get the price of their own level; levels poe.ninja doesn't list say \"no price\". Names read elsewhere on screen (the minimap) no longer get a price, and labels no longer blink.",
            fr: "Les gemmes taillées et les flux ont le prix de leur propre niveau ; les niveaux absents de poe.ninja disent « pas de prix ». Les noms lus ailleurs à l'écran (la mini-carte) n'ont plus de prix, et les étiquettes ne clignotent plus.",
          },
        ],
      },
      {
        heading: { en: "Price check", fr: "Price check" },
        items: [
          {
            en: "\"Price on poe.ninja\" opens the item's page on poe.ninja, in your league.",
            fr: "« Price on poe.ninja » ouvre la page de l'objet sur poe.ninja, dans votre ligue.",
          },
          {
            en: "Negative values keep their minus (\"-13% to Cold Resistance\" was searched as 13 and added to the resistance total).",
            fr: "Les valeurs négatives gardent leur signe (« -13% to Cold Resistance » était cherché comme 13 et ajouté au total des résistances).",
          },
        ],
      },
      {
        heading: { en: "Options", fr: "Options" },
        items: [
          {
            en: "The search goes from one result to the next (arrows, Enter), with a button per section found.",
            fr: "La recherche passe d'un résultat à l'autre (flèches, Entrée), avec un bouton par section trouvée.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.16",
    kind: "features",
    title: { en: "A help page, a search in the options", fr: "Une page d'aide, une recherche dans les options" },
    sections: [
      {
        heading: { en: "New", fr: "Nouveautés" },
        items: [
          {
            en: "A ? button, in the title bar and on the overlay, opens a help page: how to use each feature, step by step.",
            fr: "Un bouton ?, dans la barre de titre et sur l'overlay, ouvre une page d'aide : comment utiliser chaque fonction, pas à pas.",
          },
          {
            en: "A search box at the top of the options finds a setting by its name or description.",
            fr: "Une zone de recherche en haut des options retrouve un réglage par son nom ou sa description.",
          },
          {
            en: "Currency bar: one currency at a time by default (clicking one unticks the other); an option keeps several at once.",
            fr: "Barre des monnaies : une monnaie à la fois par défaut (en cliquer une décoche l'autre) ; une option garde plusieurs à la fois.",
          },
          {
            en: "An option turns off the strike-through on the modifiers a currency would remove: they are only coloured.",
            fr: "Une option enlève le trait sur les modificateurs qu'une monnaie retirerait : ils sont seulement colorés.",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "Values can be typed in the overlay's boxes (price check), not only changed with the arrows.",
            fr: "Les valeurs se tapent au clavier dans les cases de l'overlay (price check), plus seulement avec les flèches.",
          },
          {
            en: "Back from the options opened from the overlay shows the overlay again; currencies show their price in the main window.",
            fr: "Revenir des options ouvertes depuis l'overlay réaffiche l'overlay ; les monnaies affichent leur prix dans la fenêtre principale.",
          },
          {
            en: "Go to hideout (F5): the chat no longer flashes on screen.",
            fr: "Aller au hideout (F5) : le chat ne s'affiche plus à l'écran.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.15",
    kind: "features",
    title: { en: "A clearer help, better screen reads", fr: "Une aide plus claire, de meilleures lectures d'écran" },
    sections: [
      {
        heading: { en: "Main window", fr: "Fenêtre principale" },
        items: [
          {
            en: "The help lists every feature with its shortcut, as set in your options; a feature without a key links to the options.",
            fr: "L'aide liste chaque fonction avec son raccourci, tel que réglé dans vos options ; une fonction sans touche renvoie aux options.",
          },
        ],
      },
      {
        heading: { en: "Screen read (experimental)", fr: "Lecture d'écran (expérimentale)" },
        items: [
          {
            en: "The screen is read twice, enlarged and as it is: lines the OCR missed once are found (a Thane rune on the Runeshape tome).",
            fr: "L'écran est lu deux fois, agrandi et tel quel : les lignes ratées une fois par l'OCR sont retrouvées (une rune Thane du Runeshape tome).",
          },
          {
            en: "Greater Exalted Orbs are priced as such, no longer as Exalted Orbs; names the OCR splits or joins are found.",
            fr: "Les Greater Exalted Orbs ont leur propre prix, plus celui de l'Exalted Orb ; les noms coupés ou collés par l'OCR sont retrouvés.",
          },
          {
            en: "Rewards without a price (named skill and support gems) get a greyed \"no price\" label, and a note says the OCR is experimental.",
            fr: "Les récompenses sans prix (gemmes de compétence et de soutien nommées) ont une étiquette grise « pas de prix », et une note rappelle que l'OCR est expérimental.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.14",
    kind: "features",
    title: { en: "Reforging: Forgemarks and Bloodvials", fr: "Reforgeage : Forgemarks et Bloodvials" },
    sections: [
      {
        heading: { en: "Currencies", fr: "Monnaies" },
        items: [
          {
            en: "A new Reforging icon in the currency bar groups the Conquerors of Wraeclast materials: only the ones your item can use show, Forgemark, Greater (level 35+), Perfect (level 50+), Upgrading (items of level 35 or less) and Bloodmark.",
            fr: "Une nouvelle icône Reforgeage dans la barre des monnaies regroupe les matériaux de Conquerors of Wraeclast : seuls ceux utilisables sur votre objet s'affichent, Forgemark, Greater (niveau 35+), Perfect (niveau 50+), Amélioration (objets de niveau 35 ou moins) et Bloodmark.",
          },
          {
            en: "See the modifiers you can mark and what reforging can turn them into: the item's usual pool for Forgemarks (a prefix stays a prefix), the exclusive Bloodforged modifiers of your item type for a Bloodmark (a suffix, one per item).",
            fr: "Voyez les modificateurs que vous pouvez marquer et ce que le reforgeage peut en faire : le pool habituel de l'objet pour les Forgemarks (un préfixe reste un préfixe), les modificateurs Bloodforged exclusifs de votre type d'objet pour un Bloodmark (un suffixe, un par objet).",
          },
        ],
      },
      {
        heading: { en: "Fixes", fr: "Corrections" },
        items: [
          {
            en: "The overlay no longer closes when picking a currency version makes it smaller under the cursor.",
            fr: "L'overlay ne se ferme plus quand le choix d'une version de monnaie le rétrécit sous le curseur.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.13",
    kind: "features",
    title: { en: "Map check, item check and build profiles", fr: "Vérif. de carte, vérif. des objets et profils de build" },
    sections: [
      {
        heading: { en: "Map check", fr: "Vérif. de carte" },
        items: [
          {
            en: "A waystone or tablet copied with the mod check shortcut opens on its map check: click a modifier to mark it ⛔ brick (can't run it), ⚠ dangerous or ★ wanted, and the banner says if the map is safe for your build.",
            fr: "Une pierre de passage ou une tablette copiée avec le raccourci de vérif. des mods s'ouvre sur sa vérif. de carte : cliquez sur un modificateur pour le marquer ⛔ bloquant (impossible à faire), ⚠ dangereux ou ★ voulu, et le bandeau dit si la carte est sûre pour votre build.",
          },
        ],
      },
      {
        heading: { en: "Item check", fr: "Vérif. des objets" },
        items: [
          {
            en: "Mark the tiers you want on each modifier, ★ green, ⚠ orange or ⛔ red, with tier ranges or every tier: the overlay colours your item's modifiers and sums them up. Click a modifier in the overlay to set its rule, for every item or only that item type.",
            fr: "Marquez les tiers voulus pour chaque modificateur, ★ vert, ⚠ orange ou ⛔ rouge, avec des plages de tiers ou tous les tiers : l'overlay colore les modificateurs de votre objet et en fait le résumé. Cliquez sur un modificateur dans l'overlay pour régler sa règle, pour tous les objets ou seulement ce type d'objet.",
          },
          {
            en: "Rules can be global, global with exceptions by item type, or by item type only: your choice, in Options → Item check.",
            fr: "Les règles peuvent être globales, globales avec des exceptions par type d'objet, ou par type d'objet seulement : à vous de choisir, dans Options → Vérif. des objets.",
          },
        ],
      },
      {
        items: [
          {
            en: "Build profiles: one per character, each with its own map marks and item rules.",
            fr: "Profils de build : un par personnage, chacun avec ses marques de cartes et ses règles d'objets.",
          },
          {
            en: "Options → Backup: export and import your settings, or share only your build profiles. Personal data (POESESSID, account name) is left out unless you choose otherwise.",
            fr: "Options → Sauvegarde : exportez et importez vos réglages, ou partagez seulement vos profils de build. Les données personnelles (POESESSID, nom de compte) restent hors du fichier sauf si vous choisissez le contraire.",
          },
          {
            en: "Tooltips no longer cover the text you are pointing at.",
            fr: "Les info-bulles ne recouvrent plus le texte que vous pointez.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.12",
    kind: "features",
    title: { en: "Better price checks", fr: "Des recherches de prix plus justes" },
    sections: [
      {
        items: [
          {
            en: "Attack speed and accuracy on gloves, helmets and other armour are searched as they are on the trade site: these searches used to find nothing.",
            fr: "La vitesse d'attaque et la précision sur les gants, casques et autres armures sont recherchées comme sur le site d'échange : ces recherches ne trouvaient rien.",
          },
          {
            en: "Runes in sockets that add accuracy or attack speed to a weapon, or defences to armour, are searched correctly too.",
            fr: "Les runes en châsse qui ajoutent précision ou vitesse d'attaque à une arme, ou des défenses à une armure, sont aussi recherchées correctement.",
          },
          {
            en: "New \"Requires level … or less\" box in the price check, for levelling gear: it starts at the item's level, and you can change it.",
            fr: "Nouvelle case « Niveau requis … ou moins » dans la recherche de prix, pour l'équipement de leveling : elle part du niveau de l'objet, et vous pouvez le changer.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.11",
    kind: "features",
    title: { en: "Read the screen (experimental)", fr: "Lire l'écran (expérimental)" },
    intro: {
      en: "Press Alt + B for what can't be copied. LazyPoe2 reads the screen with Windows' text recognition, only when you press the key, and sends nothing to the game. Turn it off in Options → Experimental.",
      fr: "Appuyez sur Alt + B pour ce qui ne peut pas être copié. LazyPoe2 lit l'écran avec la reconnaissance de texte de Windows, seulement quand vous appuyez sur la touche, et n'envoie rien au jeu. Désactivable dans Options → Expérimental.",
    },
    sections: [
      {
        items: [
          {
            en: "Runeshape tome: the price of each rune (poe.ninja) beside its line, over the game, until you close the tome.",
            fr: "Tome Runeshape : le prix de chaque rune (poe.ninja) à côté de sa ligne, par-dessus le jeu, jusqu'à ce que vous fermiez le tome.",
          },
          {
            en: "Well of Souls: the tier of each option offered, for the last item you checked.",
            fr: "Puits des âmes : le tier de chaque choix proposé, pour le dernier objet vérifié.",
          },
          {
            en: "Abyssal bones: the lords' modifiers are listed whatever the item level, as the game offers them.",
            fr: "Os abyssaux : les modificateurs des seigneurs sont listés quel que soit le niveau de l'objet, comme le jeu les propose.",
          },
          {
            en: "What's new shows the last 10 updates, with a link to all of them on GitHub. \"Mod check (stays open)\" no longer has a default key: set one in Options → Shortcuts.",
            fr: "Les nouveautés montrent les 10 dernières mises à jour, avec un lien vers toutes sur GitHub. « Vérif. des mods (reste ouvert) » n'a plus de touche par défaut : choisissez-en une dans Options → Raccourcis.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.10",
    kind: "features",
    title: { en: "Clearer crafting overlay", fr: "Un overlay de craft plus clair" },
    sections: [
      {
        items: [
          {
            en: "Fractured modifiers show in gold with a \"Fractured\" badge: no currency can remove them, which is why they're left out of the removal chances.",
            fr: "Les modificateurs fracturés s'affichent en doré avec un badge « Fracturé » : aucune monnaie ne peut les retirer, c'est pourquoi ils ne comptent pas dans les chances de retrait.",
          },
          {
            en: "Clicking a currency in the bar always shows what it can add, even with the possible mods hidden in the options (Abyssal bones included).",
            fr: "Cliquer sur une monnaie dans la barre affiche toujours ce qu'elle peut ajouter, même avec les mods possibles masqués dans les options (os abyssaux compris).",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.9",
    kind: "features",
    title: { en: "See the listed items", fr: "Voir les objets en vente" },
    sections: [
      {
        items: [
          {
            en: "In the price check, the eye button next to a listing shows its item under the row: properties, implicit, and modifiers with their tiers.",
            fr: "Dans le price check, le bouton œil à côté d'une annonce affiche son objet sous la ligne : propriétés, implicite, et modificateurs avec leurs tiers.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.8",
    kind: "fixes",
    title: { en: "More accurate price check values", fr: "Des valeurs de price check plus justes" },
    sections: [
      {
        items: [
          {
            en: "Defences and Physical DPS at 20% quality now match the trade site: they were up to 5% too low on items with less quality.",
            fr: "Les défenses et le DPS physique à 20 % de qualité correspondent maintenant au site d'échange : ils étaient jusqu'à 5 % trop bas sur les objets avec moins de qualité.",
          },
          {
            en: "Those values show an \"at 20% quality\" badge, with the item's current value next to it.",
            fr: "Ces valeurs affichent un badge « à 20 % qual. », avec la valeur actuelle de l'objet à côté.",
          },
          {
            en: "Total Life and total Mana count Strength and Intelligence like the trade site: 2 Life per Strength, 2 Mana per Intelligence.",
            fr: "La Vie et le Mana totaux comptent la Force et l'Intelligence comme le site d'échange : 2 de Vie par Force, 2 de Mana par Intelligence.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.7",
    kind: "features",
    title: { en: "Softer price check bars", fr: "Des barres de price check plus discrètes" },
    sections: [
      {
        items: [
          {
            en: "The price check's value bars are thinner and a softer green.",
            fr: "Les barres de valeur du price check sont plus fines, dans un vert plus doux.",
          },
          {
            en: "Choose their colour in Options → Overlay, with the text colours.",
            fr: "Choisissez leur couleur dans Options → Overlay, avec les couleurs de texte.",
          },
        ],
      },
    ],
  },
  {
    version: "0.3.6",
    kind: "features",
    title: { en: "Price check is here", fr: "Le price check est arrivé" },
    intro: {
      en: "LazyPoe2 now prices your items right in the game, from the official trade site and poe.ninja.",
      fr: "LazyPoe2 estime maintenant le prix de vos objets directement en jeu, avec le site d'échange officiel et poe.ninja.",
    },
    sections: [
      {
        heading: { en: "How it works", fr: "Comment ça marche" },
        items: [
          {
            en: "Hover an item and press Alt + F: the overlay lists its defences, DPS, totals and modifiers, each with its tier.",
            fr: "Survolez un objet et appuyez sur Alt + F : l'overlay liste ses défenses, son DPS, ses totaux et ses modificateurs, chacun avec son tier.",
          },
          {
            en: "Its best modifiers are already ticked (T1 to T2 by default). Tick, untick, move a slider or type a value, then Search prices: the cheapest offers appear below.",
            fr: "Ses meilleurs modificateurs sont déjà cochés (T1 à T2 par défaut). Cochez, décochez, déplacez un curseur ou tapez une valeur, puis Search prices : les offres les moins chères s'affichent dessous.",
          },
          {
            en: "Similar, Exact, Base only or Tick all in one click. Trade site ↗ (or Alt + T) opens the same search on pathofexile.com.",
            fr: "Similar, Exact, Base only ou Tout cocher en un clic. Trade site ↗ (ou Alt + T) ouvre la même recherche sur pathofexile.com.",
          },
        ],
      },
      {
        heading: { en: "Currency, uniques and more", fr: "Monnaie, uniques et le reste" },
        items: [
          {
            en: "Currency, essences, runes, soul cores, fragments…: Alt + V shows the poe.ninja price, its last 7 days and the volume traded. Alt + F also lists the exchange's sellers.",
            fr: "Monnaie, essences, runes, soul cores, fragments… : Alt + V montre le prix poe.ninja, ses 7 derniers jours et le volume échangé. Alt + F liste aussi les vendeurs de l'échange.",
          },
          {
            en: "Uniques: the lines whose value was rolled are ticked, and runes and granted skills are listed.",
            fr: "Uniques : les lignes dont la valeur a été tirée sont cochées, les runes et les compétences conférées sont listées.",
          },
          {
            en: "Optional: add your trade-site login in Options to travel to a seller's hideout with the house button. Your own listings are hidden.",
            fr: "En option : ajoutez votre connexion au site d'échange dans les Options pour aller au repaire d'un vendeur avec le bouton maison. Vos propres annonces sont masquées.",
          },
        ],
      },
      {
        heading: { en: "Make it yours", fr: "À votre goût" },
        items: [
          {
            en: "Options → Price check: the tiers ticked, totals or modifiers, the totals always ticked, the listings searched.",
            fr: "Options → Price check : les tiers cochés, totaux ou modificateurs, les totaux toujours cochés, les annonces cherchées.",
          },
          {
            en: "Also new: an alternate key for every shortcut, and a pin that keeps the main window above the game. The item copy now works on every item.",
            fr: "Aussi : une touche alternative pour chaque raccourci, et une punaise qui garde la fenêtre principale au-dessus du jeu. La copie d'objet marche maintenant sur tous les objets.",
          },
        ],
      },
    ],
  },
];

/** "0.3.6-beta.1" → [0, 3, 6]. */
function numbers(version: string): number[] {
  return version.split("-")[0].split(".").map((n) => Number(n) || 0);
}

function compare(a: string, b: string): number {
  const x = numbers(a);
  const y = numbers(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

/** The notes of the releases after `lastSeen`, up to `current`, newest first. */
/** Every release's notes on GitHub, for the older ones. */
export const RELEASES_URL = "https://github.com/andyanthoine/LazyPoe2/releases";

/** The last `count` releases up to the running one, newest first. */
export function recentNotes(current: string, count = 10, notes = RELEASE_NOTES): ReleaseNotes[] {
  return notes.filter((n) => compare(n.version, current) <= 0).slice(0, count);
}

export function unseenNotes(lastSeen: string, current: string, notes = RELEASE_NOTES): ReleaseNotes[] {
  return notes.filter((n) => compare(n.version, current) <= 0 && (!lastSeen || compare(n.version, lastSeen) > 0));
}
