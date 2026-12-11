import { AdaptiveQuestion, Theme, Tier } from '../../types';
import { formatFrac, hoursWord, pickTemplate, random, TemplateFn, timesRaz, withMeta, worldFlavor } from './common';

export function generateMotionQuestion(
  tier: Tier,
  excludeTemplateId?: string | null,
  theme: Theme = 'minecraft'
): AdaptiveQuestion {
  const topic = 'motion' as const;
  const world = worldFlavor(theme);

  const tier1: TemplateFn[] = [
    () => {
      const v = random(4, 12) * 10;
      const t = random(2, 5);
      return {
        templateId: 'find_s',
        text: `Герой ${world.travel} ${t} ${hoursWord(t)} со скоростью ${v} км/ч. Сколько километров он проедет?`,
        answer: v * t,
        hint: `Путь — это скорость, повторённая столько раз, сколько часов.`,
        hints: [
          `Что известно: скорость или время? Оба? Тогда что ищем?`,
          `Путь = скорость × время.`,
        ],
        explanation: `S = ${v} × ${t} = ${v * t} км.`,
      };
    },
    () => {
      const v = random(3, 8);
      const t = random(2, 6);
      return {
        templateId: 'walk_s',
        text: `Пешеход шёл ${t} ${hoursWord(t)} со скоростью ${v} км/ч. Какой путь он прошёл (км)?`,
        answer: v * t,
        hint: `Путь = скорость × время.`,
        hints: [
          `Что известно: скорость и время.`,
          `${v} × ${t} = ?`,
        ],
        explanation: `S = ${v} × ${t} = ${v * t} км.`,
      };
    },
  ];

  const tier2: TemplateFn[] = [
    () => {
      const v = random(4, 12) * 10;
      const t = random(2, 6);
      const s = v * t;
      return {
        templateId: 'find_v',
        text: `Герой проехал ${s} км за ${t} ${hoursWord(t)}. Скорость (км/ч)?`,
        answer: v,
        hint: `Скорость говорит, сколько км за один час.`,
        hints: [
          `Как из пути и времени получить «за один час»?`,
          `Скорость = путь : время.`,
        ],
        explanation: `v = ${s} : ${t} = ${v} км/ч.`,
        method: `Скорость = путь : время. Проверка: скорость × время снова даёт путь.`,
      };
    },
    () => {
      const v = random(5, 12) * 10;
      const t = random(2, 6);
      const s = v * t;
      return {
        templateId: 'find_t',
        text: `Нужно проехать ${s} км со скоростью ${v} км/ч. Сколько часов займёт путь?`,
        answer: t,
        hint: `Время — сколько раз скорость укладывается в путь.`,
        hints: [
          `Делим путь на скорость или умножаем?`,
          `t = S : v.`,
        ],
        explanation: `t = ${s} : ${v} = ${t} ${hoursWord(t)}.`,
      };
    },
    () => {
      const v = random(4, 12) * 10;
      const t = random(2, 5);
      const s = v * t;
      return {
        templateId: 'find_s_named',
        text: `Автобус ехал ${t} ${hoursWord(t)} со скоростью ${v} км/ч. Какой путь он проехал (км)?`,
        answer: s,
        hint: `Путь = скорость × время.`,
        hints: [
          `Что известно: скорость и время.`,
          `${v} × ${t} = ?`,
        ],
        explanation: `S = ${v} × ${t} = ${s} км.`,
      };
    },
    () => {
      const minutes = [2, 3, 4, 5, 6, 10, 12, 15][random(0, 7)];
      const chunk = random(3, 9);
      const meters = chunk * minutes;
      const perHour = chunk * 60;
      return {
        templateId: 'meters_per_hour',
        text: `За ${minutes} мин прошли ${meters} м с одной и той же скоростью. Сколько метров получится за 1 час?`,
        answer: perHour,
        hint: `Сначала узнай, сколько таких отрезков времени в одном часе.`,
        hints: [
          `Час длиннее этих минут. Сколько раз они укладываются в 60 минут?`,
          `Найденное число отрезков умножь на пройденные метры.`,
        ],
        explanation: `В часе ${60 / minutes} раз по ${minutes} мин. ${meters} × ${60 / minutes} = ${perHour} м.`,
        method: `Одна скорость: переведи время в одинаковые отрезки и умножь путь одного отрезка. Ответ вычислен.`,
      };
    },
    () => {
      const add = random(2, 4);
      let oldSpeed = random(4, 8);
      if (oldSpeed === add) oldSpeed += 1;
      const newSpeed = oldSpeed + add;
      const oldTime = newSpeed * 2;
      const distance = oldSpeed * oldTime;
      const newTime = oldSpeed * 2;
      return {
        templateId: 'faster_same_path',
        text: `Путь ${distance} км занял ${oldTime} ч. За сколько часов пройдут тот же путь, если скорость станет на ${add} км/ч больше?`,
        answer: newTime,
        hint: `Скорость в условии не названа. Её можно найти из пути и времени.`,
        hints: [
          `Какое действие находит скорость по пути и времени?`,
          `К этой скорости прибавь увеличение и раздели тот же путь на новую скорость.`,
        ],
        explanation: `Сначала ${distance} : ${oldTime} = ${oldSpeed} км/ч. Новая скорость ${oldSpeed} + ${add} = ${newSpeed} км/ч. ${distance} : ${newSpeed} = ${newTime} ч.`,
        method: `Тот же путь в одну сторону: найди скорость, увеличь её и снова найди время. Ответ вычислен.`,
      };
    },
    () => {
      const day1 = random(40, 90);
      const extra = random(10, 25);
      const day2 = day1 + extra;
      const total = day1 + day2;
      return {
        templateId: 'two_days_more',
        text: `В первый день проехали ${day1} км, во второй — на ${extra} км больше. Сколько километров проехали за два дня?`,
        answer: total,
        hint: `Сначала найди путь второго дня, потом сложи.`,
        hints: [
          `Второй день: ${day1} + ${extra}.`,
          `Сложи оба дня.`,
        ],
        explanation: `Второй день ${day1} + ${extra} = ${day2} км. Всего ${day1} + ${day2} = ${total} км.`,
        method: `Два участка пути: найди второй день, затем сумму.`,
      };
    },
    () => {
      const cases: Array<[number, number, number]> = [
        [180, 2, 3],
        [120, 2, 3],
        [240, 2, 4],
        [90, 2, 3],
        [150, 2, 3],
        [240, 3, 4],
        [60, 2, 3],
      ];
      const [s, tFast, tSlow] = cases[random(0, cases.length - 1)];
      const vFast = s / tFast;
      const vSlow = s / tSlow;
      return {
        templateId: 'speed_diff_same',
        text: `Один автомобиль проехал ${s} км за ${tFast} ч, другой — тот же путь за ${tSlow} ч. На сколько километров в час первый быстрее?`,
        answer: vFast - vSlow,
        hint: `Найди обе скорости, потом их разность.`,
        hints: [
          `Скорость первого: ${s} : ${tFast}.`,
          `Скорость второго: ${s} : ${tSlow}. Вычти.`,
        ],
        explanation: `${s} : ${tFast} = ${vFast} км/ч, ${s} : ${tSlow} = ${vSlow} км/ч. Разница ${vFast - vSlow} км/ч.`,
        method: `Сравнение скоростей на одном и том же пути.`,
      };
    },
  ];

  const tier3: TemplateFn[] = [
    () => {
      const v = random(40, 80);
      const t1 = random(2, 4);
      const t2 = t1 + random(1, 3);
      return {
        templateId: 'same_v_new_s',
        text: `За ${t1} ${hoursWord(t1)} прошли ${v * t1} км. Сколько км пройдут за ${t2} ${hoursWord(t2)} с той же скоростью?`,
        answer: v * t2,
        hint: `Сначала скорость, потом новый путь.`,
        hints: [
          `Какая величина не меняется?`,
          `v = ${v * t1} : ${t1}. Затем умножь на ${t2}.`,
        ],
        explanation: `Скорость ${v} км/ч. Новый путь ${v} × ${t2} = ${v * t2} км.`,
        method: `Составная задача в 2 действия: найди скорость, затем новый путь. Проверь: путь : время = скорость.`,
      };
    },
    () => {
      const v = random(30, 70);
      const t1 = random(2, 4);
      const t2 = random(1, 3);
      const s1 = v * t1;
      const s2 = v * t2;
      return {
        templateId: 'two_legs',
        text: `Сначала ехали ${t1} ${hoursWord(t1)} со скоростью ${v} км/ч, потом ещё ${t2} ${hoursWord(t2)} с той же скоростью. Весь путь (км)?`,
        answer: s1 + s2,
        hint: `Найди каждый участок, потом сложи.`,
        hints: [
          `Первый участок: ${v} × ${t1}.`,
          `Второй участок: ${v} × ${t2}. Сложи пути.`,
        ],
        explanation: `${v} × ${t1} = ${s1}, ${v} × ${t2} = ${s2}. Всего ${s1 + s2} км.`,
        alternativeSolutions: [`Можно сложить время: (${t1} + ${t2}) × ${v} = ${s1 + s2}.`],
      };
    },
    () => {
      const tPart = random(2, 4);
      const v1 = random(4, 9) * 10;
      const v2 = random(4, 9) * 10;
      const s = (v1 + v2) * tPart;
      const t = tPart * 2;
      const avg = s / t;
      return {
        templateId: 'avg_two_parts',
        text: `Ехали ${tPart} ч со скоростью ${v1} км/ч, потом ещё ${tPart} ч со скоростью ${v2} км/ч. Какая средняя скорость на всём пути (км/ч)?`,
        answer: avg,
        hint: `Средняя скорость — весь путь, делённый на всё время.`,
        hints: [
          `Найди оба участка и сложи.`,
          `Раздели сумму путей на сумму часов ${t}.`,
        ],
        explanation: `${v1}×${tPart} + ${v2}×${tPart} = ${s} км. Время ${t} ч. ${s} : ${t} = ${avg} км/ч.`,
        method: `Средняя скорость — не среднее арифметическое скоростей, а S : t.`,
      };
    },
    () => {
      // Пешеход 4–6 км/ч, велосипед 12–18 км/ч, запас 1–2 ч, догон 1–3 ч.
      const cases: Array<{ vSlow: number; vFast: number; tHead: number; catchT: number }> = [
        { vSlow: 5, vFast: 15, tHead: 2, catchT: 1 },
        { vSlow: 4, vFast: 12, tHead: 2, catchT: 1 },
        { vSlow: 6, vFast: 12, tHead: 1, catchT: 1 },
        { vSlow: 5, vFast: 10, tHead: 2, catchT: 2 },
        { vSlow: 4, vFast: 10, tHead: 3, catchT: 2 },
        { vSlow: 6, vFast: 18, tHead: 2, catchT: 1 },
      ];
      const c = cases[random(0, cases.length - 1)];
      return {
        templateId: 'catch_up',
        text: `Пешеход вышел на ${c.tHead} ${hoursWord(c.tHead)} раньше со скоростью ${c.vSlow} км/ч. Велосипедист едет ${c.vFast} км/ч в ту же сторону. Через сколько часов велосипедист догонит пешехода?`,
        answer: c.catchT,
        hint: `Сначала узнай, какой запас пути успел сделать пешеход.`,
        hints: [
          `Запас пути: ${c.vSlow} × ${c.tHead}.`,
          `Велосипедист быстрее на ${c.vFast - c.vSlow} км/ч. Раздели запас на эту разность.`,
        ],
        explanation: `Запас ${c.vSlow * c.tHead} км. Сближение ${c.vFast - c.vSlow} км/ч. Время ${c.vSlow * c.tHead} : ${c.vFast - c.vSlow} = ${c.catchT} ч.`,
        method: `Погоня в одном направлении: запас пути делят на разность скоростей. Скорости как у пешехода и велосипеда.`,
      };
    },
    () => {
      const v1 = random(3, 9);
      const v2 = random(3, 9);
      const t = random(2, 6);
      const s = (v1 + v2) * t;
      return {
        templateId: 'meeting_time',
        text: `Из двух пунктов одновременно навстречу вышли двое. Первый идёт ${v1} км/ч, второй — ${v2} км/ч. Расстояние ${s} км. Через сколько часов они встретятся?`,
        answer: t,
        hint: `Каждый час расстояние уменьшается на сумму скоростей.`,
        hints: [
          `На сколько километров они вместе приближаются за 1 час?`,
          `Время встречи = расстояние : скорость сближения.`,
        ],
        explanation: `Скорость сближения ${v1} + ${v2} = ${v1 + v2} км/ч. ${s} : ${v1 + v2} = ${t} ч.`,
        alternativeSolutions: [`За 1 ч сблизятся на ${v1 + v2} км, за ${t} ч — на ${s} км.`],
        method: `Встречное движение: скорости складывают, затем путь делят на скорость сближения.`,
      };
    },
    () => {
      const v1 = random(50, 90);
      const v2 = random(50, 90);
      const t = random(4, 12);
      const s = (v1 + v2) * t;
      return {
        templateId: 'meet_min',
        text: `С двух концов лыжной трассы навстречу вышли двое. Один идёт ${v1} м/мин, другой — ${v2} м/мин. Они встретились через ${t} мин. Какая длина трассы (м)?`,
        answer: s,
        hint: `До встречи каждый шёл ${t} мин. Сложи оба пути.`,
        hints: [
          `Первый прошёл ${v1} × ${t} м.`,
          `Второй — ${v2} × ${t} м. Сложи.`,
        ],
        explanation: `${v1} × ${t} + ${v2} × ${t} = ${s} м. Или (${v1} + ${v2}) × ${t} = ${s}.`,
        method: `Встречное движение в метрах и минутах. 50–90 м/мин — спокойный ход лыжника, не спринт.`,
      };
    },
    () => {
      const v1 = random(3, 8);
      const v2 = random(3, 8);
      const t = random(2, 5);
      const s = (v1 + v2) * t;
      return {
        templateId: 'opposite_find_t',
        text: `Из посёлка одновременно в противоположные стороны вышли двое: ${v1} км/ч и ${v2} км/ч. Через сколько часов расстояние между ними станет ${s} км?`,
        answer: t,
        hint: `Они удаляются. За час расстояние растёт на сумму скоростей.`,
        hints: [
          `За 1 ч между ними прибавляется ${v1} + ${v2} км.`,
          `Время = ${s} : эту сумму.`,
        ],
        explanation: `${v1} + ${v2} = ${v1 + v2} км/ч. ${s} : ${v1 + v2} = ${t} ч.`,
        method: `Движение в противоположные стороны: путь делят на сумму скоростей.`,
      };
    },
  ];

  const tier4: TemplateFn[] = [
    () => {
      const v = random(30, 70);
      const tWalk = random(2, 4);
      const tAfter = random(2, 3);
      const s = v * (tWalk + tAfter);
      return {
        templateId: 'two_parts',
        text: `Скорость ${v} км/ч. Ехали ${tWalk} ${hoursWord(tWalk)}, час отдыхали, потом ещё ${tAfter} ${hoursWord(tAfter)} с той же скоростью. Какой весь путь (км)?`,
        answer: s,
        hint: `Отдых пути не добавляет — складывай только часы в движении.`,
        hints: [
          `Сколько часов машина реально ехала?`,
          `Путь = скорость × (время в движении).`,
        ],
        explanation: `В движении ${tWalk} + ${tAfter} = ${tWalk + tAfter} ч. ${v} × ${tWalk + tAfter} = ${s} км. Час отдыха не считаем.`,
        alternativeSolutions: [`Можно: ${v}×${tWalk} и ${v}×${tAfter}, потом сложить.`],
      };
    },
    () => {
      const v = random(40, 80);
      const t1 = random(2, 4);
      const s2 = v * random(3, 5);
      return {
        templateId: 'find_t2',
        text: `За ${t1} ${hoursWord(t1)} прошли ${v * t1} км. За сколько часов с той же скоростью пройдут ещё ${s2} км?`,
        answer: s2 / v,
        hint: `Одинаковая скорость — сначала найди её.`,
        hints: [
          `v = путь : время для первого куска.`,
          `Новое время = новый путь : скорость.`,
        ],
        explanation: `v = ${v} км/ч. t = ${s2} : ${v} = ${s2 / v} ч.`,
      };
    },
    () => {
      const v1 = random(4, 10);
      const v2 = random(4, 10);
      const t = random(2, 5);
      const s = (v1 + v2) * t;
      return {
        templateId: 'meeting_s',
        text: `Навстречу друг другу вышли двое: ${v1} км/ч и ${v2} км/ч. Они встретились через ${t} ${hoursWord(t)}. Какое расстояние было между ними в начале (км)?`,
        answer: s,
        hint: `Найди, сколько километров они вместе прошли до встречи.`,
        hints: [
          `Скорость сближения — сумма скоростей.`,
          `Путь = скорость сближения × время.`,
        ],
        explanation: `${v1} + ${v2} = ${v1 + v2} км/ч. ${v1 + v2} × ${t} = ${s} км.`,
        alternativeSolutions: [`Первый прошёл ${v1} × ${t} = ${v1 * t} км, второй ${v2} × ${t} = ${v2 * t} км. Вместе ${s} км.`],
        method: `Встречное движение: путь равен сумме путей обоих до встречи.`,
      };
    },
    () => {
      const v1 = random(5, 12);
      const v2 = random(5, 12);
      const t = random(2, 5);
      const s = (v1 + v2) * t;
      return {
        templateId: 'opposite_s',
        text: `Из одного пункта одновременно в противоположные стороны вышли двое: ${v1} км/ч и ${v2} км/ч. Какое расстояние будет между ними через ${t} ${hoursWord(t)} (км)?`,
        answer: s,
        hint: `Они удаляются друг от друга. Скорости складывают.`,
        hints: [
          `За час расстояние между ними растёт на сумму скоростей.`,
          `Путь = (${v1} + ${v2}) × ${t}.`,
        ],
        explanation: `${v1} + ${v2} = ${v1 + v2} км/ч. ${v1 + v2} × ${t} = ${s} км.`,
        alternativeSolutions: [`Первый ушёл на ${v1 * t} км, второй на ${v2 * t} км. Между ними ${s} км.`],
        method: `Движение в противоположные стороны: скорости складывают, как при встречном.`,
      };
    },
    () => {
      const v = random(40, 90);
      const tGone = random(2, 4);
      const tLeft = random(2, 5);
      const s = v * (tGone + tLeft);
      const left = v * tLeft;
      return {
        templateId: 'path_left',
        text: `Нужно проехать ${s} км со скоростью ${v} км/ч. Уже ехали ${tGone} ${hoursWord(tGone)}. Сколько километров ещё осталось?`,
        answer: left,
        hint: `Сначала узнай, сколько уже проехали, потом вычти из всего пути.`,
        hints: [
          `Пройденный путь: ${v} × ${tGone}.`,
          `Остаток = весь путь − уже проеханное.`,
        ],
        explanation: `Проехали ${v} × ${tGone} = ${v * tGone} км. Осталось ${s} − ${v * tGone} = ${left} км.`,
        alternativeSolutions: [`Осталось ехать ${tLeft} ч: ${v} × ${tLeft} = ${left} км.`],
      };
    },
    () => {
      const v = random(5, 12) * 10;
      const t1 = random(2, 4);
      const rest = random(2, 5);
      const s = v * (t1 + rest);
      const leftT = rest;
      return {
        templateId: 'hours_left',
        text: `Нужно проехать ${s} км со скоростью ${v} км/ч. Уже ехали ${t1} ${hoursWord(t1)}. Сколько часов ещё осталось ехать?`,
        answer: leftT,
        hint: `Сначала узнай всё время пути, потом вычти уже потраченное.`,
        hints: [
          `Всё время: ${s} : ${v}.`,
          `Из этого времени вычти ${t1}.`,
        ],
        explanation: `${s} : ${v} = ${t1 + rest} ч. Осталось ${t1 + rest} − ${t1} = ${leftT} ч.`,
        alternativeSolutions: [`Уже проехали ${v * t1} км, осталось ${v * rest} км, ${v * rest} : ${v} = ${leftT} ч.`],
      };
    },
    () => {
      const partsGone = random(2, 4);
      const partsLeft = random(1, 3);
      const t1 = partsGone;
      const t2 = random(2, 4);
      const unit = t2 * random(8, 15);
      const s1 = unit * partsGone;
      const sLeft = unit * partsLeft;
      const v1 = s1 / t1;
      const v2 = sLeft / t2;
      const totalParts = partsGone + partsLeft;
      return {
        templateId: 'remaining_new_speed',
        text: `Автобус ехал ${t1} ${hoursWord(t1)} со скоростью ${v1} км/ч и проехал ${formatFrac(partsGone, totalParts)} пути. С какой скоростью (км/ч) ехать оставшуюся часть за ${t2} ${hoursWord(t2)}?`,
        answer: v2,
        hint: `Сначала найди весь путь, потом остаток, потом новую скорость.`,
        hints: [
          `Уже проехали ${s1} км — это ${formatFrac(partsGone, totalParts)} пути.`,
          `Остаток раздели на ${t2} ч.`,
        ],
        explanation: `Весь путь ${unit * totalParts} км. Осталось ${sLeft} км. ${sLeft} : ${t2} = ${v2} км/ч.`,
        method: `Доля пути → остаток → новая скорость. Долю в тексте даём несократимой.`,
      };
    },
    () => {
      const times = [2, 3, 4][random(0, 2)];
      const unit = random(8, 20) * 5;
      const s = unit * (times + 1);
      const slowPath = unit;
      return {
        templateId: 'meet_ratio',
        text: `Из двух городов, расстояние между которыми ${s} км, навстречу вышли два поезда. Скорость пассажирского в ${times} ${timesRaz(times)} больше скорости товарного. На каком расстоянии от города товарного поезда они встретятся (км)?`,
        answer: slowPath,
        hint: `Весь путь делится на ${times + 1} равных частей: одну проходит более медленный, остальные — быстрый.`,
        hints: [
          `За одинаковое время пассажирский проходит в ${times} ${timesRaz(times)} больше.`,
          `Товарный пройдёт 1 часть из ${times + 1}. ${s} : ${times + 1}.`,
        ],
        explanation: `${s} : ${times + 1} = ${slowPath} км — путь товарного до встречи.`,
        alternativeSolutions: [`Пассажирский прошёл ${times} × ${slowPath} = ${times * slowPath} км. Проверка: ${slowPath} + ${times * slowPath} = ${s}.`],
        method: `Встреча при кратных скоростях: путь делят пропорционально скоростям.`,
      };
    },
    () => {
      const k = [3, 4, 5][random(0, 2)];
      const t = random(2, 4);
      const vCar = random(4, 12) * 10;
      const extra = vCar * t * (k - 1);
      const vHeli = k * vCar;
      return {
        templateId: 'heli_times_car',
        text: `Скорость вертолёта в ${k} ${timesRaz(k)} больше скорости машины. За ${t} ч вертолёт пролетел на ${extra} км больше, чем машина за то же время. Скорость вертолёта (км/ч)?`,
        answer: vHeli,
        hint: `Разница путей за одинаковое время — это разность скоростей, умноженная на время.`,
        hints: [
          `За час вертолёт опережает машину на ${extra} : ${t} км.`,
          `Эта разница — ещё ${k - 1} «скоростей машины». Найди скорость машины, затем умножь на ${k}.`,
        ],
        explanation: `Разность скоростей ${extra} : ${t} = ${extra / t} км/ч = ${k - 1} долей машины. Машина ${vCar} км/ч, вертолёт ${vHeli} км/ч.`,
        method: `Разность путей даёт разность скоростей.`,
      };
    },
  ];

  const byTier = { 1: tier1, 2: tier2, 3: tier3, 4: tier4 };
  return withMeta(topic, tier, pickTemplate(byTier[tier], excludeTemplateId));
}
