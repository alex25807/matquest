import { AdaptiveQuestion, Theme, Tier, TopicId } from '../../types';

export const random = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export const daysWord = (n: number): string => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return 'день';
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'дня';
  return 'дней';
};

export const hoursWord = (n: number): string => {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return 'час';
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'часа';
  return 'часов';
};

/** «в 3 раза», «в 5 раз». */
export const timesRaz = (n: number): string => {
  const n10 = Math.abs(n) % 10;
  const n100 = Math.abs(n) % 100;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'раза';
  return 'раз';
};

export interface NounForms {
  one: string;
  few: string;
  many: string;
}

/**
 * Форма существительного после числительного:
 * 1 карандаш, 2–4 карандаша, 5+ карандашей; 11–14 — всегда «много».
 */
export function ruPlural(n: number, forms: NounForms): string {
  const n10 = Math.abs(n) % 10;
  const n100 = Math.abs(n) % 100;
  if (n10 === 1 && n100 !== 11) return forms.one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms.few;
  return forms.many;
}

/** «24 жетона», «5 жетонов», «21 жетон». */
export function ruCount(n: number, forms: NounForms): string {
  return `${n} ${ruPlural(n, forms)}`;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function reduceFrac(n: number, d: number): [number, number] {
  if (d === 0) return [n, d];
  const g = gcd(n, d);
  const sign = d < 0 ? -1 : 1;
  return [(n / g) * sign, (d / g) * sign];
}

/** Несократимая запись «3/4». */
export function formatFrac(n: number, d: number): string {
  const [nn, dd] = reduceFrac(n, d);
  return `${nn}/${dd}`;
}

export const N = {
  pencil: { one: 'карандаш', few: 'карандаша', many: 'карандашей' },
  shelf: { one: 'полка', few: 'полки', many: 'полок' },
  pack: { one: 'пачка', few: 'пачки', many: 'пачек' },
  notebook: { one: 'тетрадь', few: 'тетради', many: 'тетрадей' },
  ruble: { one: 'рубль', few: 'рубля', many: 'рублей' },
  appleTree: { one: 'яблоня', few: 'яблони', many: 'яблонь' },
  plumTree: { one: 'слива', few: 'сливы', many: 'слив' },
  cherryTree: { one: 'вишня', few: 'вишни', many: 'вишен' },
  page: { one: 'страница', few: 'страницы', many: 'страниц' },
  part: { one: 'деталь', few: 'детали', many: 'деталей' },
  jar: { one: 'банка', few: 'банки', many: 'банок' },
  box: { one: 'ящик', few: 'ящика', many: 'ящиков' },
  sticker: { one: 'наклейка', few: 'наклейки', many: 'наклеек' },
  kid: { one: 'ребёнок', few: 'ребёнка', many: 'детей' },
  lesson: { one: 'урок', few: 'урока', many: 'уроков' },
  break: { one: 'перемена', few: 'перемены', many: 'перемен' },
  century: { one: 'век', few: 'века', many: 'веков' },
  bush: { one: 'куст', few: 'куста', many: 'кустов' },
  trip: { one: 'рейс', few: 'рейса', many: 'рейсов' },
  machine: { one: 'машина', few: 'машины', many: 'машин' },
  roll: { one: 'рулон', few: 'рулона', many: 'рулонов' },
  bag: { one: 'мешок', few: 'мешка', many: 'мешков' },
  sotka: { one: 'сотка', few: 'сотки', many: 'соток' },
  cup: { one: 'стакан', few: 'стакана', many: 'стаканов' },
  cube: { one: 'кубик', few: 'кубика', many: 'кубиков' },
  tree: { one: 'дерево', few: 'дерева', many: 'деревьев' },
} as const satisfies Record<string, NounForms>;

export function capFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type TemplateDraft = Omit<AdaptiveQuestion, 'id' | 'topic' | 'tier'>;
export type TemplateFn = () => TemplateDraft;

export function pickTemplate(templates: TemplateFn[], excludeId?: string | null): TemplateDraft {
  const built = templates.map((fn) => fn());
  const pool = excludeId ? built.filter((t) => t.templateId !== excludeId) : built;
  const list = pool.length > 0 ? pool : built;
  return list[random(0, list.length - 1)];
}

export function makeId(topic: TopicId, tier: Tier): string {
  return `${topic}_t${tier}_${Date.now()}_${random(100, 999)}`;
}

export function withMeta(
  topic: TopicId,
  tier: Tier,
  draft: TemplateDraft
): AdaptiveQuestion {
  const hints = draft.hints?.length ? draft.hints : [draft.hint];
  return {
    id: makeId(topic, tier),
    topic,
    tier,
    ...draft,
    hints,
    hint: hints[0],
    method:
      draft.method ||
      'Запиши, что известно и что нужно найти. Выбери действие и проверь ответ обратным действием.',
  };
}

export interface WorldFlavor {
  hero: string;
  /** «едет на вагонетке» — уже в нужном падеже. */
  travel: string;
  loot: NounForms;
  /** «в городе», «в шахте» — уже с предлогом. */
  placeIn: string;
}

const CHESTS: NounForms = { one: 'сундук', few: 'сундука', many: 'сундуков' };

export function worldFlavor(theme: Theme): WorldFlavor {
  switch (theme) {
    case 'space':
      return {
        hero: 'пилот',
        travel: 'летит на ракете',
        loot: { one: 'кристалл', few: 'кристалла', many: 'кристаллов' },
        placeIn: 'на орбитальной станции',
      };
    case 'spiderman':
      return {
        hero: 'герой',
        travel: 'мчится по паутине',
        loot: { one: 'жетон', few: 'жетона', many: 'жетонов' },
        placeIn: 'в городе',
      };
    case 'dragon':
      return {
        hero: 'наездник',
        travel: 'летит на драконе',
        loot: { one: 'овечка', few: 'овечки', many: 'овечек' },
        placeIn: 'на острове Олух',
      };
    default:
      return {
        hero: 'строитель',
        travel: 'едет на вагонетке',
        loot: { one: 'изумруд', few: 'изумруда', many: 'изумрудов' },
        placeIn: 'в шахте',
      };
  }
}

export { CHESTS };
