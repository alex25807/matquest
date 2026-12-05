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
  tierUp?: boolean;
  isPuzzle?: boolean;
  isDiagnostic?: boolean;
}

/** Короткие нейтральные фразы после верного ответа. Тема и «рекорд» сюда не входят. */
export const CORRECT_LINES = [
  'Верно. Следующая задача.',
  'Да. Дальше.',
  'Так. Следующая.',
  'Верно.',
  'Сходится. Дальше.',
];

export const COMEBACK_LINES = [
  'Теперь верно. Следующая задача.',
  'Да, так. Дальше.',
];

export const PUZZLE_CORRECT_LINES = ['Верно.', 'Да, так.', 'Ход нашёлся.', 'Заметил подвох.'];

export const RECORD_SUMMARY_LINE =
  'В этом раунде серия длиннее прежнего рекорда.';

/** Прежний рекорд должен быть уже не крошечным и из более ранней игры. */
export const MIN_PREVIOUS_BEST_FOR_RECORD = 5;

const FLOWERY =
  /личный рекорд|город может|так растёт мастерство|непростой случай|не простой блок|непростой полёт|беззубик кивнул|так и учатся|так приручают|так город и защищают/i;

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

export function isFloweryPraise(line: string): boolean {
  return FLOWERY.test(line);
}

/**
 * Рекорд серии — только если уже был рекорд не меньше 5 (не первый заход
 * и не крошечная серия) и текущий пик его превосходит.
 */
export function shouldAnnounceStreakRecord(previousBest: number, peakStreak: number): boolean {
  return previousBest >= MIN_PREVIOUS_BEST_FOR_RECORD && peakStreak > previousBest;
}

export function praiseBand(context: PraiseContext = {}): PraiseBand {
  if (context.cameBack) return 'steady';
  return 'brief';
}

export function getPraiseFor(context: PraiseContext = {}): string {
  if (context.isPuzzle) return pick(PUZZLE_CORRECT_LINES);
  if (context.cameBack) return pick(COMEBACK_LINES);
  return pick(CORRECT_LINES);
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
