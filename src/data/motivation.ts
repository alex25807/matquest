import { Theme, Tier } from '../types';

export type PraiseBand = 'brief' | 'steady' | 'warm';

export interface PraiseContext {
  theme?: Theme;
  tier?: Tier | number;
  helpUsed?: boolean;
  streak?: number;
  topicStreak?: number;
  cameBack?: boolean;
  personalBest?: boolean;
  isPuzzle?: boolean;
  isDiagnostic?: boolean;
}

const briefByTheme: Record<Theme, string[]> = {
  minecraft: ['Верно.', 'Да, так.', 'Блок встал на место.', 'Счёт сходится.'],
  space: ['Верно.', 'Курс верный.', 'Да, так.', 'Координаты сходятся.'],
  spiderman: ['Верно.', 'Да, так.', 'Паутина держит.', 'Счёт сходится.'],
  dragon: ['Верно.', 'Да, так.', 'Полёт ровный.', 'Счёт сходится.'],
};

const steadyByTheme: Record<Theme, string[]> = {
  minecraft: [
    'Хорошо получилось.',
    'Аккуратно решил.',
    'Ещё один кристалл в рюкзак.',
    'Так и строят ряд за рядом.',
  ],
  space: [
    'Хорошо получилось.',
    'Аккуратно решил.',
    'Ещё одна звезда на карте.',
    'Расчёт держит курс.',
  ],
  spiderman: [
    'Хорошо получилось.',
    'Аккуратно решил.',
    'Ещё один захват на месте.',
    'Так город и защищают — шаг за шагом.',
  ],
  dragon: [
    'Хорошо получилось.',
    'Аккуратно решил.',
    'Ещё один виток над островом.',
    'Беззубик кивнул: расчёт верный.',
  ],
};

const warmByTheme: Record<Theme, string[]> = {
  minecraft: [
    'Это уже не простой блок — ты собрал схему.',
    'Три верных подряд по теме. Так растёт мастерство.',
    'Сначала промах, потом верно. Так и учатся в шахте.',
    'Новый личный рекорд серии. Продолжай в том же темпе.',
  ],
  space: [
    'Задача посложнее, и ты её посчитал.',
    'Три верных подряд по теме. Курс устойчивый.',
    'Сначала промах, потом верно. Так и держат орбиту.',
    'Новый личный рекорд серии. Можно идти дальше.',
  ],
  spiderman: [
    'Это уже непростой случай — ты справился.',
    'Три верных подряд по теме. Сеть стала крепче.',
    'Сначала промах, потом верно. Так и учатся герои.',
    'Новый личный рекорд серии. Город может на тебя рассчитывать.',
  ],
  dragon: [
    'Это уже непростой полёт — ты рассчитал его.',
    'Три верных подряд по теме. Дракон рядом.',
    'Сначала промах, потом верно. Так приручают сложное.',
    'Новый личный рекорд серии. Можно набирать высоту.',
  ],
};

const puzzleBrief = ['Верно.', 'Да, так.', 'Ход нашёлся.', 'Заметил подвох.'];
const puzzleWarm = [
  'Здесь нужен был другой взгляд — и ты его нашёл.',
  'Хорошая смекалка.',
  'Сначала мимо, потом в точку. Так и разгадывают.',
];

const encouragementMessages = [
  'Пока не то. Можно ещё раз прочитать условие.',
  'Ошибка не страшная. Попробуй другой шаг.',
  'Сейчас мимо. Посмотри, что именно спрашивают.',
  'Не сошлось. Разберём по шагам, если нужно.',
  'Бывает. Следующая попытка может быть короче.',
];

export const famousPeople = [
  { name: 'Илон Маск', achievement: 'создал ракеты SpaceX и электромобили Tesla', math: 'инженерное дело, физика, программирование' },
  { name: 'Альберт Эйнштейн', achievement: 'открыл теорию относительности', math: 'высшая математика, физика' },
  { name: 'Билл Гейтс', achievement: 'основал Microsoft и стал одним из богатейших людей мира', math: 'программирование, алгоритмы' },
  { name: 'Сергей Королёв', achievement: 'отправил первого человека в космос', math: 'инженерия, баллистика' },
  { name: 'Мария Мейер', achievement: 'стала великим программистом, написав первую компьютерную программу', math: 'математический анализ, логика' },
  { name: 'Николай Лобачевский', achievement: 'создал новую геометрию, изменившую науку', math: 'геометрия, математический анализ' },
  { name: 'Софья Ковалевская', achievement: 'стала первой женщиной-профессором математики', math: 'математический анализ, механика' },
  { name: 'Марк Цукерберг', achievement: 'создал Facebook, объединив миллиарды людей', math: 'алгоритмы, теория графов' },
  { name: 'Михаил Ломоносов', achievement: 'стал величайшим учёным России', math: 'математика, химия, физика' },
  { name: 'Стив Джобс', achievement: 'создал iPhone и изменил мир технологий', math: 'дизайн, пропорции, геометрия' },
];

function pick(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)];
}

function themeOf(context?: PraiseContext): Theme {
  return context?.theme ?? 'minecraft';
}

export function praiseBand(context: PraiseContext = {}): PraiseBand {
  if (context.personalBest) return 'warm';
  if (context.cameBack) return 'warm';
  if ((context.topicStreak ?? 0) >= 3 || (context.streak ?? 0) >= 5) return 'warm';
  if (context.isPuzzle) return 'steady';
  if (context.isDiagnostic) return 'brief';
  if (context.helpUsed) return 'brief';
  if ((context.tier ?? 1) <= 1) return 'brief';
  if ((context.tier ?? 1) >= 3) return 'warm';
  return 'steady';
}

export function getPraiseFor(context: PraiseContext = {}): string {
  const band = praiseBand(context);
  const theme = themeOf(context);
  if (context.isPuzzle) {
    if (band === 'warm') return pick(puzzleWarm);
    return pick(puzzleBrief);
  }
  if (band === 'warm') {
    if (context.personalBest) return warmByTheme[theme][3];
    if (context.cameBack) return warmByTheme[theme][2];
    if ((context.topicStreak ?? 0) >= 3) return warmByTheme[theme][1];
    return warmByTheme[theme][0];
  }
  if (band === 'steady') return pick(steadyByTheme[theme]);
  return pick(briefByTheme[theme]);
}

export const getFamousPerson = () => {
  return famousPeople[Math.floor(Math.random() * famousPeople.length)];
};

export const getPraise = () => getPraiseFor({ isDiagnostic: true });

export const getEncouragement = () => {
  return encouragementMessages[Math.floor(Math.random() * encouragementMessages.length)];
};

export const themeGreetings: Record<string, string[]> = {
  minecraft: [
    'Привет, строитель! Готов возводить новые знания?',
    'Добро пожаловать в мир математики! Как в Майнкрафте, тут тоже нужно добывать ресурсы — знания.',
    'Алмазный уровень знаний ждёт тебя. Копай глубже.',
  ],
  space: [
    'Привет, исследователь космоса! Готов к межгалактическому путешествию?',
    'Капитан, математические координаты загружены. Курс на знания.',
    'Вселенная чисел бесконечна. Давай исследуем её вместе.',
  ],
  spiderman: [
    'Привет, герой! Твоя суперсила — математика.',
    'С великой силой приходит великая ответственность решать задачи.',
    'Паутина знаний становится всё крепче. Вперёд.',
  ],
  dragon: [
    'Привет, викинг! Готов приручить дракона математики?',
    'Тоффинг ждёт. Давай покажем, что математика — это круто.',
    'Беззубик верит в тебя. Полетели к новым знаниям.',
  ],
};

export const getThemeGreeting = (theme: string) => {
  const greetings = themeGreetings[theme] || themeGreetings.minecraft;
  return greetings[Math.floor(Math.random() * greetings.length)];
};

export const achievements = [
  { id: 'first_correct', name: 'Первый шаг', description: 'Реши первую задачу правильно', icon: '⭐' },
  { id: 'ten_correct', name: 'Десятка!', description: 'Реши 10 задач правильно', icon: '🏅' },
  { id: 'fifty_correct', name: 'Полтинник', description: 'Реши 50 задач правильно', icon: '🏆' },
  { id: 'streak_3', name: 'Серия!', description: '3 правильных ответа подряд', icon: '🔥' },
  { id: 'streak_5', name: 'Огонь!', description: '5 правильных ответов подряд', icon: '💥' },
  { id: 'level_up', name: 'Повышение!', description: 'Достигни 2 уровня', icon: '📈' },
  { id: 'perfect_test', name: 'Идеально!', description: 'Пройди тест без ошибок', icon: '💎' },
  { id: 'explorer', name: 'Исследователь', description: 'Попробуй все темы', icon: '🗺️' },
];
