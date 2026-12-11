import { AdaptiveQuestion, Theme, Tier } from '../../types';
import { capFirst, formatFrac, gcd, pickTemplate, random, ruCount, TemplateFn, withMeta, worldFlavor } from './common';

const RU_DEN = ['', '', 'вторая', 'третья', 'четвёртая', 'пятая', 'шестая', 'седьмая', 'восьмая', 'девятая', 'десятая'];
const RU_DEN_PL = ['', '', 'вторых', 'третьих', 'четвёртых', 'пятых', 'шестых', 'седьмых', 'восьмых', 'девятых', 'десятых'];

function fracWords(n: number, d: number): string {
  if (n === 1) return `одна ${RU_DEN[d]}`;
  return `${['', '', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'][n]} ${RU_DEN_PL[d]}`;
}

function tenthsStr(tenths: number): string {
  return `${Math.floor(tenths / 10)},${tenths % 10}`;
}

function mixedStr(whole: number, n: number, d: number): string {
  const [nn, dd] = [n, d];
  const g = gcd(nn, dd);
  return `${whole} ${nn / g}/${dd / g}`;
}

/** Сумма n/d; если результат не целое — null. Без eval. */
function wholeFromParts(parts: Array<[number, number]>): number | null {
  let num = 0;
  let den = 1;
  for (const [n, d] of parts) {
    if (d === 0) return null;
    num = num * d + n * den;
    den *= d;
    const g = gcd(num, den);
    num /= g;
    den /= g;
  }
  if (den !== 1 || !Number.isInteger(num) || num < 0) return null;
  return num;
}

export function generateFractionsQuestion(
  tier: Tier,
  excludeTemplateId?: string | null,
  theme: Theme = 'minecraft'
): AdaptiveQuestion {
  const topic = 'fractions' as const;
  const world = worldFlavor(theme);

  const tier1: TemplateFn[] = [
    () => {
      const d = random(2, 8);
      const n = random(1, d);
      return {
        templateId: 'how_many_parts',
        text: `Пирог разрезали на ${d} равных кусков, взяли ${n}. Какое число в знаменателе дроби ${n}/${d}?`,
        answer: d,
        hint: `Знаменатель — на сколько равных частей разделили целое.`,
        hints: [
          `Что показывает нижнее число дроби?`,
          `Целое разделили на ${d} кусков.`,
        ],
        explanation: `Знаменатель ${d}: столько равных долей в целом. Числитель ${n} — сколько долей взяли.`,
      };
    },
    () => {
      const d = random(2, 9);
      const n = random(1, d);
      return {
        templateId: 'numerator',
        text: `Дробь: ${fracWords(n, d)}. Какое число в числителе?`,
        answer: n,
        hint: `Числитель — сколько долей взяли.`,
        hints: [
          `Слушай первое слово дроби: «${fracWords(n, d).split(' ')[0]}».`,
          `Это ${n} из ${d} долей.`,
        ],
        explanation: `${fracWords(n, d)} записывают как ${n}/${d}. Числитель — ${n}.`,
      };
    },
    () => {
      const d = random(4, 10);
      const n = random(1, d - 1);
      const left = d - n;
      return {
        templateId: 'slices_left',
        text: `Пирог разрезали на ${d} равных кусков, съели ${n}. Сколько кусков осталось?`,
        answer: left,
        hint: `Остаток — это все куски минус съеденные.`,
        hints: [
          `Всего равных кусков было ${d}.`,
          `Вычти съеденные: ${d} − ${n}.`,
        ],
        explanation: `${d} − ${n} = ${left} кусков. Это ${formatFrac(left, d)} пирога.`,
      };
    },
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const n1 = random(1, d - 1);
      const n2 = d - n1;
      return {
        templateId: 'sum_to_one',
        text: `Вычисли ${formatFrac(n1, d)} + ${formatFrac(n2, d)}. Сколько целых получится?`,
        answer: 1,
        hint: `Знаменатели одинаковые — сложи числители и сравни с целым.`,
        hints: [
          `Сложи верхние числа: ${n1} + ${n2}.`,
          `Если числитель стал равен знаменателю ${d}, это одно целое.`,
        ],
        explanation: `${n1} + ${n2} = ${d}, значит ${d}/${d} = 1.`,
        method: `Дроби с одним знаменателем: сложи числители. Если числитель равен знаменателю, сумма — 1.`,
      };
    },
  ];

  const tier2: TemplateFn[] = [
    () => {
      const d = [2, 4, 5, 8, 10][random(0, 4)];
      const whole = d * random(4, 12);
      return {
        templateId: 'one_part',
        text: `Найди 1/${d} от ${whole}.`,
        answer: whole / d,
        hint: `Одна доля — целое, делённое на знаменатель.`,
        hints: [
          `На сколько равных частей делим ${whole}?`,
          `${whole} : ${d} = ?`,
        ],
        explanation: `1/${d} от ${whole} = ${whole} : ${d} = ${whole / d}.`,
        method: `Чтобы найти 1/${d} от числа, раздели это число на ${d}. Проверь: доля × ${d} снова даёт целое.`,
      };
    },
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const n = d === 2 ? 1 : random(2, d - 1);
      const part = random(6, 20);
      const whole = part * d;
      const value = part * n;
      return {
        templateId: 'n_parts_plain',
        text: `Найди ${formatFrac(n, d)} от ${whole}.`,
        answer: value,
        hint: `Сначала одну долю, потом возьми таких долей ${n}.`,
        hints: [
          `Одна доля: ${whole} : ${d}.`,
          `Теперь умножь эту долю на ${n}.`,
        ],
        explanation: `${whole} : ${d} = ${part}. ${part} × ${n} = ${value}.`,
        alternativeSolutions: [`Можно ${whole} × ${n} : ${d} = ${value}.`],
        method: `Доля от числа: раздели целое на знаменатель, затем умножь на числитель. Проверь обратным действием.`,
      };
    },
    () => {
      const d = [4, 5, 6, 8, 10][random(0, 4)];
      const n1 = random(1, d - 2);
      const n2 = random(1, d - n1);
      return {
        templateId: 'same_den_sum',
        text: `Вычисли числитель суммы: ${n1}/${d} + ${n2}/${d} = ?/${d}`,
        answer: n1 + n2,
        hint: `Если знаменатели одинаковые, складывают только верхние числа.`,
        hints: [
          `Знаменатель ${d} не меняется.`,
          `Сложи числители: ${n1} + ${n2}.`,
        ],
        explanation: `${n1} + ${n2} = ${n1 + n2}, поэтому сумма ${n1 + n2}/${d}.`,
        method: `Дроби с одинаковым знаменателем: складывай числители, знаменатель оставь.`,
      };
    },
    () => {
      const minutes = 60;
      const pairs: Array<[number, number]> = [
        [1, 2],
        [1, 3],
        [2, 3],
        [1, 4],
        [3, 4],
        [1, 5],
        [2, 5],
        [1, 6],
      ];
      const [n, d] = pairs[random(0, pairs.length - 1)];
      const value = (minutes / d) * n;
      return {
        templateId: 'hour_fraction',
        text: `Час — это 60 минут. Сколько минут в ${formatFrac(n, d)} часа?`,
        answer: value,
        hint: `Найди одну долю часа, потом возьми нужное число долей.`,
        hints: [
          `Одна доля часа: 60 : ${d}.`,
          `Умножь эту долю на ${n}.`,
        ],
        explanation: `60 : ${d} = ${minutes / d}. ${minutes / d} × ${n} = ${value} мин.`,
      };
    },
    () => {
      const d = [2, 4, 5, 8, 10][random(0, 4)];
      const whole = d * random(5, 12);
      const part = whole / d;
      const rest = whole - part;
      return {
        templateId: 'rest_after_unit',
        text: `От числа ${whole} взяли ${formatFrac(1, d)}. Чему равен остаток?`,
        answer: rest,
        hint: `Сначала найди одну долю, потом вычти её из целого.`,
        hints: [
          `Одна доля: ${whole} : ${d}.`,
          `Остаток = целое − эта доля.`,
        ],
        explanation: `${formatFrac(1, d)} от ${whole} = ${part}. Осталось ${whole} − ${part} = ${rest}.`,
      };
    },
    () => {
      const d = [3, 4, 5][random(0, 2)];
      const part = random(2, 9);
      const whole = part * d;
      return {
        templateId: 'whole_from_unit_named',
        text: `Одна ${d === 3 ? 'третья' : d === 4 ? 'четвёртая' : 'пятая'} часть поля равна ${part} га. Какова площадь всего поля (га)?`,
        answer: whole,
        hint: `Известна одна доля — целое состоит из ${d} таких долей.`,
        hints: [
          `1/${d} поля — это ${part} га.`,
          `Целое: ${part} × ${d}.`,
        ],
        explanation: `${part} × ${d} = ${whole} га.`,
        method: `Нахождение целого по единичной доле площади.`,
      };
    },
  ];

  const tier3: TemplateFn[] = [
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const n = d === 2 ? 1 : random(2, d - 1);
      const part = random(6, 20);
      const whole = part * d;
      const value = part * n;
      return {
        templateId: 'n_parts',
        text: `${capFirst(world.placeIn)} ${ruCount(whole, world.loot)}. Сколько ${world.loot.many} получится, если взять ${formatFrac(n, d)} от них?`,
        answer: value,
        hint: `Сначала найди одну долю, потом возьми таких долей ${n}.`,
        hints: [
          `На сколько равных долей делим ${ruCount(whole, world.loot)}?`,
          `Одну долю умножь на ${n}: столько долей просят.`,
        ],
        explanation: `${whole} : ${d} = ${part} — одна доля. ${part} × ${n} = ${value}.`,
        alternativeSolutions: [`Можно ${whole} × ${n} : ${d} = ${value}.`],
      };
    },
    () => {
      const d = [2, 4, 5, 8][random(0, 3)];
      const n = random(1, d - 1);
      const part = random(10, 25);
      const whole = part * d;
      const value = part * n;
      return {
        templateId: 'fabric_share',
        text: `Кусок ткани ${whole} м. От него отрезали ${formatFrac(n, d)}. Сколько метров отрезали?`,
        answer: value,
        hint: `Ищем долю от длины ткани.`,
        hints: [
          `Сначала ${whole} : ${d} — длина одной доли.`,
          `Затем умножь на ${n}.`,
        ],
        explanation: `${whole} : ${d} = ${part} м — одна доля. ${part} × ${n} = ${value} м.`,
        method: `Именованная величина: сначала доля единицы (м), потом нужное число долей.`,
      };
    },
    () => {
      const d = [3, 4, 5, 6, 8][random(0, 4)];
      const n1 = random(2, d);
      const n2 = random(1, n1 - 1);
      return {
        templateId: 'same_den_sub',
        text: `Вычисли числитель разности: ${n1}/${d} − ${n2}/${d} = ?/${d}`,
        answer: n1 - n2,
        hint: `Знаменатель тот же — вычитай только числители.`,
        hints: [
          `Нижнее число ${d} не трогай.`,
          `${n1} − ${n2} = ?`,
        ],
        explanation: `${n1} − ${n2} = ${n1 - n2}, поэтому разность ${n1 - n2}/${d}.`,
        method: `Дроби с одинаковым знаменателем: вычитай числители, знаменатель оставь.`,
      };
    },
    () => {
      const d = [4, 5, 8, 10][random(0, 3)];
      const n = random(1, d - 1);
      const part = random(6, 15);
      const whole = part * d;
      const rest = whole - part * n;
      return {
        templateId: 'left_after_share',
        text: `Было ${whole} м ленты. Отрезали ${formatFrac(n, d)}. Сколько метров осталось?`,
        answer: rest,
        hint: `Можно найти отрезанное и вычесть или взять оставшиеся доли.`,
        hints: [
          `Отрезали ${n} долей из ${d}. Осталось ${d - n} долей.`,
          `Одна доля: ${whole} : ${d}.`,
        ],
        explanation: `Одна доля ${part} м. Отрезали ${part * n} м. Осталось ${rest} м.`,
        alternativeSolutions: [`Осталось ${formatFrac(d - n, d)}: ${part} × ${d - n} = ${rest}.`],
      };
    },
    () => {
      const d = [3, 4, 5, 6][random(0, 3)];
      const n = random(1, d - 1);
      const part = random(8, 20);
      const whole = part * d;
      const taken = part * n;
      return {
        templateId: 'named_share',
        text: `В банке ${whole} мл сока. Выпили ${formatFrac(n, d)}. Сколько миллилитров выпили?`,
        answer: taken,
        hint: `Ищем долю от объёма.`,
        hints: [
          `Одна доля: ${whole} : ${d}.`,
          `Таких долей ${n}: умножь.`,
        ],
        explanation: `${whole} : ${d} = ${part} мл. ${part} × ${n} = ${taken} мл.`,
      };
    },
    () => {
      const received = random(4, 12) * 10;
      const existing = received * 10;
      const now = existing + received;
      return {
        templateId: 'tenth_plus_new',
        text: `В библиотеку поступило ${received} новых книг — это одна десятая часть тех, что уже стояли на полках. Сколько книг стало в библиотеке после поступления?`,
        answer: now,
        hint: `Сначала найди, сколько книг уже было, потом прибавь новые.`,
        hints: [
          `Если ${received} — это 1/10, то все старые книги: ${received} × 10.`,
          `Теперь сложи старые и новые.`,
        ],
        explanation: `Уже было ${received} × 10 = ${existing}. Стало ${existing} + ${received} = ${now}.`,
        alternativeSolutions: [`Новые — 1/10 старых: стало 11/10 старых: ${existing} × 11 : 10 = ${now}.`],
        method: `Нахождение числа по его доле, затем сумма «было + пришло».`,
      };
    },
    () => {
      const rolls = random(2, 6) * 2;
      const each = random(2, 8) * 2;
      const total = rolls * each;
      const left = total / 4;
      return {
        templateId: 'used_three_quarters_left',
        text: `Купили ${rolls} одинаковых рулонов обоев по ${each} м. Израсходовали три четверти купленной длины. Сколько метров обоев осталось?`,
        answer: left,
        hint: `Сначала вся длина, потом оставшаяся четверть.`,
        hints: [
          `Всего метров: ${rolls} × ${each}.`,
          `Израсходовали 3/4, значит осталась 1/4.`,
        ],
        explanation: `Всего ${total} м. Осталась 1/4: ${total} : 4 = ${left} м.`,
        alternativeSolutions: [`3/4 от ${total} = ${total - left} м израсходовали. ${total} − ${total - left} = ${left}.`],
        method: `Сначала целое, затем оставшаяся доля.`,
      };
    },
  ];

  const tier4: TemplateFn[] = [
    () => {
      const d = [3, 4, 5][random(0, 2)];
      const n = random(1, d - 1);
      const part = random(8, 16);
      const whole = part * d;
      const taken = part * n;
      const rest = whole - taken;
      return {
        templateId: 'rest_of_fraction',
        text: `Было ${ruCount(whole, world.loot)}. Отдали ${formatFrac(n, d)} от этого количества. Сколько ${world.loot.many} осталось?`,
        answer: rest,
        hint: `Остаток — это целое минус взятая часть, или «недостающие» доли.`,
        hints: [
          `Сколько долей отдали? Сколько долей осталось из ${d}?`,
          `Можно найти ${n}/${d} от ${whole} и вычесть из целого.`,
        ],
        explanation: `${formatFrac(n, d)} от ${whole} = ${taken}. Осталось ${whole} − ${taken} = ${rest}. Это ${formatFrac(d - n, d)}.`,
        alternativeSolutions: [`Осталось ${d - n} долей: ${whole} : ${d} × ${d - n} = ${rest}.`],
      };
    },
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const n = d === 2 ? 1 : random(1, d - 1);
      const part = random(4, 12);
      const whole = part * d;
      const value = part * n;
      return {
        templateId: 'whole_from_part',
        text: `${formatFrac(n, d)} числа равны ${value}. Найди это число.`,
        answer: whole,
        hint: `Известны несколько долей — сначала найди одну, потом целое.`,
        hints: [
          `Одна доля: ${value} : ${n}.`,
          `Целое состоит из ${d} таких долей.`,
        ],
        explanation: `${value} : ${n} = ${part} — одна доля. Целое: ${part} × ${d} = ${whole}.`,
        alternativeSolutions: [`Можно ${value} × ${d} : ${n} = ${whole}.`],
        method: `Нахождение числа по его дроби: раздели известную часть на числитель и умножь на знаменатель.`,
      };
    },
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const part = random(5, 16);
      const whole = part * d;
      const rest = whole - part;
      return {
        templateId: 'whole_from_rest',
        text: `Осталась ${formatFrac(1, d)} числа, это ${part}. Найди исходное число.`,
        answer: whole,
        hint: `Известна одна доля — целое состоит из ${d} таких долей.`,
        hints: [
          `${formatFrac(1, d)} — это ${part}.`,
          `Целое: ${part} × ${d}.`,
        ],
        explanation: `Одна доля ${part}, всего долей ${d}. Число ${part} × ${d} = ${whole}.`,
        alternativeSolutions: [`Если осталась ${formatFrac(1, d)}, то отдали ${formatFrac(d - 1, d)} = ${rest}, но спрашивают целое.`],
      };
    },
    () => {
      const d = [3, 4, 5, 6][random(0, 3)];
      const n1 = random(1, d - 2);
      const n2 = random(1, d - n1 - 1);
      const part = random(6, 14);
      const whole = part * d;
      const rest = part * (d - n1 - n2);
      return {
        templateId: 'two_shares_rest',
        text: `Было ${ruCount(whole, world.loot)}. Сначала отдали ${formatFrac(n1, d)}, потом ещё ${formatFrac(n2, d)}. Сколько ${world.loot.many} осталось?`,
        answer: rest,
        hint: `Сложи отданные доли и найди, какая часть осталась.`,
        hints: [
          `Отдали ${n1} + ${n2} = ${n1 + n2} долей из ${d}.`,
          `Осталось ${d - n1 - n2} долей. Одна доля: ${whole} : ${d}.`,
        ],
        explanation: `Отдали ${formatFrac(n1 + n2, d)}. Осталось ${formatFrac(d - n1 - n2, d)}: ${part} × ${d - n1 - n2} = ${rest}.`,
      };
    },
    () => {
      const cheap = random(6, 18) * 4;
      const expensive = cheap * 3;
      const sum = cheap + expensive;
      return {
        templateId: 'two_prices_third',
        text: `За две книги заплатили ${sum} рублей. Цена одной составляет треть цены другой. Сколько рублей стоит более дорогая книга?`,
        answer: expensive,
        hint: `Дешёвая — одна доля, дорогая — три такие же доли. Всего четыре доли.`,
        hints: [
          `Раздели сумму на 4 равные части.`,
          `Дорогая — три такие части.`,
        ],
        explanation: `${sum} : 4 = ${cheap} — дешёвая. Дорогая ${cheap} × 3 = ${expensive}.`,
        alternativeSolutions: [`Проверка: ${cheap} + ${expensive} = ${sum}, и ${cheap} × 3 = ${expensive}.`],
        method: `Целое из четырёх долей, дорогая — три доли.`,
      };
    },
    () => {
      const cases: Array<{ w: number; d: [number, number, number] }> = [
        { w: 30, d: [6, 3, 5] },
        { w: 60, d: [4, 5, 6] },
        { w: 60, d: [3, 4, 5] },
        { w: 120, d: [4, 5, 6] },
        { w: 48, d: [3, 4, 8] },
        { w: 90, d: [2, 5, 9] },
      ];
      const c = cases[random(0, cases.length - 1)];
      const a = c.w / c.d[0];
      const b = c.w / c.d[1];
      const e = c.w / c.d[2];
      const rest = c.w - a - b - e;
      return {
        templateId: 'three_shares_rest',
        text: `Поймали ${c.w} рыб. ${formatFrac(1, c.d[0])} — ерши, ${formatFrac(1, c.d[1])} — караси, ${formatFrac(1, c.d[2])} — щуки, остальные — окуни. Сколько окуней?`,
        answer: rest,
        hint: `Найди каждую названную часть и вычти их из улова.`,
        hints: [
          `Ерши ${c.w} : ${c.d[0]}, караси ${c.w} : ${c.d[1]}, щуки ${c.w} : ${c.d[2]}.`,
          `Окуни — остаток.`,
        ],
        explanation: `${a} + ${b} + ${e} = ${a + b + e}. Окуней ${c.w} − ${a + b + e} = ${rest}.`,
        method: `Сумма известных долей, затем остаток.`,
      };
    },
    // Десятичные и смешанные — в тире 4 (в Моро это скорее 5 класс, в Петерсоне встречаются раньше).
    () => {
      const tenths = random(1, 9);
      return {
        templateId: 'decimal_tenths',
        text: `Число ${tenthsStr(tenths)} — это сколько десятых?`,
        answer: tenths,
        hint: `После запятой в первом разряде стоят десятые доли.`,
        hints: [
          `Десятичная дробь ${tenthsStr(tenths)} — это ${tenths} долей по одной десятой.`,
          `Одна целая — 10 десятых. Здесь целых нет, только десятые.`,
        ],
        explanation: `${tenthsStr(tenths)} = ${tenths}/10, то есть ${tenths} десятых.`,
        method: `Первый знак после запятой — десятые.`,
      };
    },
    () => {
      const tenths = random(1, 9);
      const whole = 10 * random(3, 12);
      const value = (whole / 10) * tenths;
      return {
        templateId: 'decimal_of_number',
        text: `Найди ${tenthsStr(tenths)} от ${whole}.`,
        answer: value,
        hint: `${tenthsStr(tenths)} — это ${tenths} десятых, то есть ${formatFrac(tenths, 10)}.`,
        hints: [
          `Сначала найди одну десятую: ${whole} : 10.`,
          `Потом возьми таких десятых ${tenths}.`,
        ],
        explanation: `${whole} : 10 = ${whole / 10}. ${whole / 10} × ${tenths} = ${value}.`,
        method: `Десятичная доля от числа: переведи её в обыкновенную и найди долю от целого.`,
      };
    },
    () => {
      const a = random(2, 8);
      const b = random(1, 9 - a);
      const sum = a + b;
      return {
        templateId: 'decimal_add_tenths',
        text: `Сложи десятые ${tenthsStr(a)} + ${tenthsStr(b)}. Ответ запиши как число десятых (сколько десятых в сумме, не десятичную дробь).`,
        answer: sum,
        hint: `Складывай десятые как доли со знаменателем 10. Сумма меньше 1.`,
        hints: [
          `${tenthsStr(a)} — это ${a} десятых, ${tenthsStr(b)} — ${b} десятых.`,
          `Сложи десятые: ${a} + ${b}. Переноса в целые нет.`,
        ],
        explanation: `${a}/10 + ${b}/10 = ${sum}/10. В сумме ${sum} десятых.`,
        method: `Десятые с одним разрядом, без перехода через 1, чтобы ответ был однозначным.`,
      };
    },
    () => {
      const tenths = [15, 25, 16, 24, 32, 18][random(0, 5)];
      return {
        templateId: 'decimal_how_many_tenths',
        text: `Сколько десятых в числе ${tenthsStr(tenths)}? Учитывай и целые: одна целая — это 10 десятых.`,
        answer: tenths,
        hint: `Переведи всё число в десятые: целые тоже станут десятыми.`,
        hints: [
          `В одной целой 10 десятых.`,
          `${Math.floor(tenths / 10)} целых — это ${Math.floor(tenths / 10) * 10} десятых, плюс ещё ${tenths % 10}.`,
        ],
        explanation: `${tenthsStr(tenths)} = ${tenths}/10. Десятых ${tenths}.`,
        method: `Чтобы узнать, сколько десятых в десятичной, сдвинь запятую на один знак вправо.`,
      };
    },
    () => {
      const d = [2, 3, 4, 5][random(0, 3)];
      const whole = random(2, 6);
      const n = random(1, d - 1);
      return {
        templateId: 'mixed_wholes',
        text: `В смешанном числе ${mixedStr(whole, n, d)} сколько целых?`,
        answer: whole,
        hint: `Смешанное число — это целая часть и дробная рядом.`,
        hints: [
          `Посмотри на число слева от дроби.`,
          `Дробь ${formatFrac(n, d)} — это ещё не целое, её не прибавляй к ответу.`,
        ],
        explanation: `${mixedStr(whole, n, d)} = ${whole} целых и ещё ${formatFrac(n, d)}. Целых — ${whole}.`,
        method: `В смешанном числе целое стоит слева, дробь справа. Спрашивают только целое.`,
      };
    },
    () => {
      const d = [3, 4, 5, 8][random(0, 3)];
      const whole = random(1, 4);
      const n = random(1, d - 1);
      const improper = whole * d + n;
      const denWord = d === 3 ? 'третьих' : d === 4 ? 'четвёртых' : d === 5 ? 'пятых' : 'восьмых';
      return {
        templateId: 'mixed_to_improper',
        text: `Смешанное число ${mixedStr(whole, n, d)} запиши неправильной дробью. Сколько ${denWord} получится?`,
        answer: improper,
        hint: `Целые переведи в такие же доли, затем прибавь числитель.`,
        hints: [
          `В одной целой ${d} таких долей.`,
          `${whole} целых — это ${whole} × ${d} долей, плюс ещё ${n}.`,
        ],
        explanation: `${whole} × ${d} = ${whole * d}. ${whole * d} + ${n} = ${improper}. Это ${improper}/${d}.`,
        method: `Смешанное в неправильную: целые × знаменатель, плюс числитель.`,
      };
    },
    () => {
      const d = [2, 4, 5][random(0, 2)];
      const n1 = random(1, d - 1);
      const n2 = d - n1;
      const w1 = random(1, 4);
      const w2 = random(1, 4);
      const sum = w1 + w2 + 1;
      return {
        templateId: 'mixed_add_whole',
        text: `Вычисли ${mixedStr(w1, n1, d)} + ${mixedStr(w2, n2, d)}. Сколько целых получится?`,
        answer: sum,
        hint: `Сложи целые отдельно, дробные части — отдельно.`,
        hints: [
          `Целые: ${w1} + ${w2}.`,
          `Дроби ${formatFrac(n1, d)} + ${formatFrac(n2, d)} дают ещё одно целое.`,
        ],
        explanation: `${w1} + ${w2} = ${w1 + w2}. ${n1}/${d} + ${n2}/${d} = 1. Всего ${sum}.`,
        method: `Смешанные с одним знаменателем: целые к целым, дроби к дробям. Если дроби сложились в 1, прибавь её к целым.`,
      };
    },
    () => {
      const cases: Array<Array<[number, number]>> = [
        [[1, 2], [1, 3], [1, 6]],
        [[1, 3], [1, 2], [1, 6]],
        [[1, 2], [1, 4], [1, 4]],
        [[1, 2], [1, 2]],
      ];
      const valid = cases
        .map((parts) => ({ parts, sum: wholeFromParts(parts) }))
        .filter((c): c is { parts: Array<[number, number]>; sum: number } => c.sum !== null);
      const c = valid[random(0, valid.length - 1)] ?? { parts: [[1, 2], [1, 2]] as Array<[number, number]>, sum: 1 };
      const expr = c.parts.map(([n, d]) => formatFrac(n, d)).join(' + ');
      return {
        templateId: 'unlike_sum_whole',
        text: `Вычисли ${expr}. Сколько целых получится?`,
        answer: c.sum,
        hint: `Приведи дроби к общему знаменателю, сложи числители и посмотри, сколько целых вышло.`,
        hints: [
          `Найди общее нижнее число для всех знаменателей.`,
          `После сложения раздели числитель на знаменатель — столько целых.`,
        ],
        explanation: `${expr} = ${c.sum}.`,
        method: `Разные знаменатели: общее кратное, новые числители, сумма. В тире 4 — только суммы, дающие целое.`,
      };
    },
  ];

  const byTier = { 1: tier1, 2: tier2, 3: tier3, 4: tier4 };
  return withMeta(topic, tier, pickTemplate(byTier[tier], excludeTemplateId));
}
