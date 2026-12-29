const builds = [
  ["Маяк", "Lighthouse", 19, 21, "Сделай винтовую лестницу и круговую галерею под фонарём.", "Add spiral stairs and a wraparound lantern gallery."],
  ["Кузница", "Forge", 17, 15, "Размести горн под навесом, а рядом поставь бочку для закалки.", "Shelter a hearth and quenching barrel under a canopy."],
  ["Обсерватория", "Observatory", 27, 27, "Раскрой купол и направь телескоп на горизонт.", "Open the dome and aim a telescope at the horizon."],
  ["Оранжерея", "Greenhouse", 23, 35, "Собери стеклянные арки и проложи каналы между грядками.", "Build glass arches and irrigation channels between beds."],
  ["Таверна", "Tavern", 21, 25, "Внизу устрой зал с камином, наверху — комнаты с балконом.", "Build a hall with a fireplace below rooms with a balcony."],
  ["Библиотека", "Library", 29, 23, "Соедини два яруса стеллажей мостиком над читальным залом.", "Bridge two tiers of shelves above the reading room."],
  ["Ветряная мельница", "Windmill", 25, 21, "Покажи привод от лопастей к жерновам и склад муки.", "Connect sails to millstones and add flour storage."],
  ["Рынок", "Market", 35, 29, "Расставь пять разноцветных лавок вокруг фонтана.", "Arrange five colourful stalls around a fountain."],
  ["Сторожевая башня", "Watchtower", 13, 13, "Добавь сигнальный костёр и бойницы на разных уровнях.", "Add a signal fire and staggered arrow slits."],
  ["Почтовая станция", "Post office", 19, 15, "Сделай стойку выдачи, сортировочную и голубятню на крыше.", "Add a counter, sorting room and rooftop dovecote."],
  ["Арена", "Arena", 45, 45, "Подними трибуны над полем и спрячь два выхода под ними.", "Raise stands above the field and hide two exits beneath them."],
  ["Мастерская картографа", "Cartography studio", 15, 17, "Собери настенную карту и освети чертёжный стол через крышу.", "Make a map wall and a skylit drawing desk."],
  ["Храм", "Temple", 31, 39, "Проведи посетителя через колоннаду к алтарю в луче света.", "Lead visitors through a colonnade to a sunlit altar."],
  ["Вокзал", "Station", 49, 27, "Накрой две платформы общим сводом и добавь часы.", "Span two platforms with a vaulted roof and add a clock."],
  ["Дом пасечника", "Beekeeper’s cottage", 21, 19, "Устрой цветник с ульями и мастерскую для свечей.", "Plant flowers around hives and add a candle workshop."],
  ["Акведук", "Aqueduct", 53, 13, "Проведи воду по пяти аркам к небольшому резервуару.", "Carry water over five arches into a cistern."],
  ["Театр", "Theatre", 35, 33, "Сделай сцену со сменными декорациями и ложи по бокам.", "Flank a stage with private boxes and movable scenery."],
  ["Лагерь археологов", "Excavation camp", 29, 31, "Обнажи часть скелета в раскопе и поставь палатки у края.", "Expose a fossil in a trench and pitch tents nearby."],
  ["Часовая башня", "Clock tower", 17, 17, "Собери четыре циферблата и подвесь маятник в центре.", "Build four clock faces around a suspended pendulum."],
  ["Пекарня", "Bakery", 15, 19, "Встрой две печи в стену и открой витрину на улицу.", "Fit two ovens into a wall and open a street-facing display."],
  ["Баня", "Bathhouse", 25, 23, "Раздели купели перегородками и спрячь костры для эффекта пара.", "Partition the pools and hide campfires for steam."],
];

const settings = [
  ["на скале", "on a cliff", "Вынеси террасу за край на каменных опорах.", "Extend a terrace on stone supports."],
  ["в пустыне", "in the desert", "Используй песчаник и затени вход тканевым навесом.", "Use sandstone and shade the entrance with an awning."],
  ["на болоте", "in a swamp", "Подними пол на сваях и добавь дощатые мостки.", "Raise the floor on stilts and add a boardwalk."],
  ["в тайге", "in the taiga", "Сочетай еловые балки с замшелым камнем и фонарями.", "Pair spruce beams with mossy stone and lanterns."],
  ["на парящем острове", "on a floating island", "Добавь причал для дирижабля и свисающие цепи.", "Add an airship dock and hanging chains."],
  ["в ледяной пещере", "in an ice cave", "Подсвети лёд морскими фонарями и оформи вход кристаллами.", "Backlight ice with sea lanterns and frame the entrance with crystals."],
];

export const ideas = builds.flatMap(([name, en, w, d, task, taskEn]) =>
  settings.map(([place, placeEn, detail, detailEn]) => ({
    title: [name + " " + place, en + " " + placeEn],
    size: w + " × " + d,
    description: [task + " " + detail, taskEn + " " + detailEn],
  }))
);
