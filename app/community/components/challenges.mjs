export const tracks = [
  ["Органика","Organics"],
  ["Детализация","Detailing"],
  ["Ландшафт","Landscape"],
  ["Архитектура","Architecture"],
  ["Фигуры и силуэты","Shapes and silhouettes"]
];

const subjects = [
  [
    "Спящий дракон|Sleeping dragon", "Кит в прыжке|Breaching whale", "Стая скатов|School of rays", "Гигантский папоротник|Giant fern",
    "Олень в движении|Running stag", "Коралловый риф|Coral reef", "Сова на ветке|Perched owl", "Каменный голем|Stone golem",
    "Лиса у норы|Fox by a den", "Цветущая сакура|Cherry blossom", "Щупальца кракена|Kraken tentacles", "Гнездо феникса|Phoenix nest",
    "Древесный дух|Tree spirit", "Подводная медуза|Jellyfish", "Пещерные грибы|Cave mushrooms", "Бабочка на цветке|Butterfly on a flower",
    "Морской конёк|Seahorse", "Хищное растение|Carnivorous plant", "Динозавр в джунглях|Jungle dinosaur", "Черепаха с островом|Island turtle"
  ],
  [
    "Прилавок травника|Herbalist stall", "Окно ювелира|Jeweller’s window", "Балкон с цветами|Flower balcony", "Вход в шахту|Mine entrance",
    "Письменный стол|Writing desk", "Корабельный штурвал|Ship wheel", "Уголок алхимика|Alchemy corner", "Каминная полка|Mantelpiece",
    "Стойка трактирщика|Tavern bar", "Витрина пекарни|Bakery window", "Кузнечный верстак|Smith’s bench", "Японские ворота|Japanese gate",
    "Лавка портного|Tailor shop", "Фонтан во дворе|Courtyard fountain", "Склад снастей|Fishing gear shed", "Крыша башни|Tower roof",
    "Арка с гербом|Heraldic arch", "Комната часовщика|Clockmaker’s room", "Телега купца|Merchant cart", "Садовый колодец|Garden well"
  ],
  [
    "Вулканическая кальдера|Volcanic caldera", "Ледниковая долина|Glacial valley", "Песчаный каньон|Sandstone canyon", "Озеро в кратере|Crater lake",
    "Речная дельта|River delta", "Горный перевал|Mountain pass", "Болотные острова|Marsh islands", "Террасы рисовых полей|Rice terraces",
    "Базальтовое побережье|Basalt coast", "Карстовая воронка|Karst sinkhole", "Лесное ущелье|Forest ravine", "Горячие источники|Hot springs",
    "Пустынный оазис|Desert oasis", "Каменные столбы|Stone pillars", "Мангровая бухта|Mangrove bay", "Снежное плато|Snow plateau",
    "Подземная река|Underground river", "Обрыв над морем|Sea cliff", "Вересковая пустошь|Heather moor", "Затопленный карьер|Flooded quarry"
  ],
  [
    "Городская ратуша|Town hall", "Дворец на воде|Water palace", "Университетский корпус|University hall", "Жилой небоскрёб|Residential tower",
    "Готический собор|Gothic cathedral", "Галерея искусств|Art gallery", "Чайный дом|Tea house", "Отель на склоне|Hillside hotel",
    "Крепость на границе|Border fortress", "Римские термы|Roman baths", "Рыбацкий посёлок|Fishing village", "Караван-сарай|Caravanserai",
    "Здание суда|Courthouse", "Особняк лесничего|Forester’s mansion", "Крытый мост|Covered bridge", "Портовый терминал|Port terminal",
    "Горный монастырь|Mountain monastery", "Вилла с атриумом|Atrium villa", "Павильон выставки|Exhibition pavilion", "Фабрика дирижаблей|Airship factory"
  ],
  [
    "Силуэт рыцаря|Knight silhouette", "Двойная спираль|Double helix", "Песочные часы|Hourglass", "Кольцо Мёбиуса|Möbius strip",
    "Профиль волка|Wolf profile", "Парящие кубы|Floating cubes", "Полумесяц|Crescent moon", "Бесконечная лестница|Endless staircase",
    "Контур парусника|Sailboat outline", "Сфера с вырезом|Cutaway sphere", "Крылья ангела|Angel wings", "Гранёный кристалл|Faceted crystal",
    "Фигура танцора|Dancer figure", "Узел из лент|Ribbon knot", "Шахматный конь|Chess knight", "Падающая звезда|Shooting star",
    "Силуэт самурая|Samurai silhouette", "Объёмная снежинка|3D snowflake", "Маска в профиль|Mask in profile", "Спиральная раковина|Spiral shell"
  ]
];

const exercises = [
  [
    "Изгиб|Curve|Начни с осевой линии из шерсти. Нарасти объём вокруг неё и убери каркас.|Start with a wool spine, add volume around it and remove the frame.",
    "Градиент|Gradient|Разложи пять оттенков от основания к светлым краям.|Blend five shades from the base to the bright edges.",
    "Ветер|Wind|Наклони форму и направь мелкие детали по ветру.|Tilt the form and sweep fine details downwind.",
    "Великан|Giant|Поставь рядом маленькую хижину для сравнения масштаба.|Add a tiny cabin to emphasise scale.",
    "Плавный контур|Smooth outline|Сгладь ступеньки на внешнем контуре плитами и люками.|Smooth the stepped outline with slabs and trapdoors.",
    "Симбиоз|Symbiosis|Вплети в форму второй живой организм и покажи, где они соприкасаются.|Interweave a second organism and show their points of contact.",
    "Биолюминесценция|Bioluminescence|Пусти по поверхности прожилки света разной толщины.|Trace glowing veins of varying widths across the surface.",
    "Окаменелость|Fossil|Покажи часть формы в разрезе каменной породы.|Reveal part of the shape in a rock cross-section.",
    "Асимметрия|Asymmetry|Смести центр тяжести и уравновесь его вытянутой деталью.|Offset the centre of mass and balance it with a long detail.",
    "Зимняя форма|Winter form|Уложи снег только на верхние плоскости и добавь свисающий лёд.|Cap upper surfaces with snow and hang ice below."
  ],
  [
    "Следы времени|Ageing|Покажи потёртые края, трещины и один свежий ремонт.|Show worn edges, cracks and one recent repair.",
    "Три слоя|Three layers|Разнеси основу, отделку и мелкие акценты на три глубины.|Separate structure, trim and accents into three depths.",
    "История владельца|Owner story|Оставь три предмета, по которым угадывается профессия хозяина.|Place three clues to the owner’s trade.",
    "Контраст фактур|Texture contrast|Сочетай гладкую поверхность с грубым камнем и металлом.|Contrast smooth surfaces with rough stone and metal.",
    "Ночной свет|Night light|Спрячь два источника света и выдели главный предмет.|Hide two lights and highlight the main object.",
    "Узор|Pattern|Создай повтор из трёх блоков и нарушь его в центре.|Repeat a three-block motif with a variation in the middle.",
    "Механизм|Mechanism|Добавь работающий элемент с рычагом и спрячь проводку.|Add a working lever mechanism and conceal the wiring.",
    "Медь|Copper|Используй три стадии окисления и закрепи их воском.|Wax three stages of oxidised copper.",
    "Заброшенность|Abandonment|Пусть мох и корни заполнят щели, сохрани читаемый контур.|Grow moss and roots through gaps while keeping the outline clear.",
    "Один акцент|Single accent|Выдели цветом только одну деталь на нейтральном фоне.|Colour a single detail against a neutral background."
  ],
  [
    "Тропа|Trail|Проложи пеший маршрут с тремя точками обзора.|Build a walking route with three overlooks.",
    "Эрозия|Erosion|Вырежи русла и сложи у подножия осыпь из гравия.|Cut gullies and pile gravel at the foot.",
    "Смена биома|Biome shift|Смешай два биома на полосе шириной 12 блоков.|Blend two biomes across a twelve-block band.",
    "Три высоты|Three heights|Сделай три уровня с перепадом минимум десять блоков между ними.|Create three levels at least ten blocks apart vertically.",
    "Руины|Ruins|Встрой в рельеф развалины и частично прикрой их грунтом.|Set ruins into the terrain and bury part of them.",
    "После ливня|After rain|Проложи сток воды от вершины к низине и добавь лужи.|Trace runoff from high ground into pools below.",
    "Дальний план|Distance|Уменьшай деревья и контраст по мере удаления от камеры.|Reduce tree size and contrast towards the horizon.",
    "Геология|Geology|Покажи слои трёх пород на открытом склоне.|Expose three rock strata on a slope.",
    "Секретный проход|Secret passage|Замаскируй проход под рельефом и обозначь вход камнями.|Hide a passage under the terrain and mark it with stones.",
    "Мосты|Bridges|Соедини два выступа мостом без опор внизу.|Span two ledges with a bridge without central supports."
  ],
  [
    "Ритм фасада|Facade rhythm|Повтори секцию пять раз, выделив центральный пролёт.|Repeat a bay five times and emphasise the central one.",
    "Световой двор|Light well|Организуй объём вокруг открытого двора с деревом.|Wrap the building around a courtyard with a tree.",
    "Своды|Vaults|Перекрой главный проход серией каменных арок.|Cover the main passage with a series of stone arches.",
    "Модуль|Modular|Собери здание из модулей шириной семь блоков.|Use seven-block-wide structural modules.",
    "Консоль|Cantilever|Вынеси верхний этаж на четыре блока за линию опор.|Project the upper floor four blocks beyond the supports.",
    "Сложная крыша|Roof study|Соедини три ската разной высоты без видимых щелей.|Join three roof pitches of different heights without gaps.",
    "Вечерний фасад|Evening facade|Подсвети вход, карнизы и окна тремя уровнями яркости.|Light the entrance, cornices and windows at three intensities.",
    "Маршрут|Circulation|Проведи посетителя от ворот до крыши без лестниц-стремянок.|Create a walkable route from gate to roof without ladders.",
    "Реконструкция|Renovation|Пристрой стеклянное крыло к старой каменной части.|Attach a glass wing to an older stone section.",
    "Фахверк|Timber framing|Покажи несущий каркас диагональными балками и светлым заполнением.|Expose diagonal timber braces against pale infill."
  ],
  [
    "Тень|Shadow|Собери плоский чёрный силуэт на белой стене.|Build a flat black silhouette on a white wall.",
    "Каркас|Wireframe|Передай форму только рёбрами толщиной один блок.|Outline the shape with one-block edges only.",
    "Негатив|Negative space|Вырежи фигуру в сплошной стене так, чтобы через неё было видно небо.|Cut the shape into a solid wall to reveal the sky.",
    "Изометрия|Isometric|Добейся узнаваемости при взгляде по диагонали сверху.|Make the form readable from a diagonal overhead view.",
    "Отражение|Reflection|Построй зеркальную копию ниже прозрачной плоскости.|Mirror the form beneath a transparent plane.",
    "Рельеф|Relief|Раздели фигуру на пять слоёв глубины.|Separate the figure into five depth layers.",
    "Распад|Dissolve|Разбей один край на отдельные кубики с растущими промежутками.|Break one edge into increasingly spaced cubes.",
    "Два цвета|Two colours|Используй только два цвета для света и тени.|Use just two colours for light and shadow.",
    "Иллюзия|Illusion|Разнеси части в пространстве и совмести их с одной точки обзора.|Align separated parts from one viewpoint.",
    "Миниатюра|Miniature|Повтори фигуру рядом в половинном масштабе.|Add a half-scale version alongside the original."
  ]
];

export const challenges = subjects.flatMap((group,track) =>
  group.flatMap((subject,i) => exercises[track].map((exercise,j) => {
    const [ru,en]=subject.split("|");
    const [style,styleEn,task,taskEn]=exercise.split("|");
    const base=[35,15,81,49,33][track];
    const step=[4,2,8,6,4][track];
    const width=base+step*((i+j)%5);
    const depth=base+step*((i*3+j)%4);
    return {
      track, title:[ru+" · "+style,en+" · "+styleEn],
      size:width+" × "+depth, description:[task,taskEn]
    };
  }))
);
