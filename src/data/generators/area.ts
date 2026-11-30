import { AdaptiveQuestion, Theme, Tier } from '../../types';
import { pickTemplate, random, TemplateFn, timesRaz, withMeta, worldFlavor } from './common';

export function generateAreaQuestion(
  tier: Tier,
  excludeTemplateId?: string | null,
  theme: Theme = 'minecraft'
): AdaptiveQuestion {
  const topic = 'area' as const;
  const world = worldFlavor(theme);

  const tier1: TemplateFn[] = [
    () => {
      const a = random(3, 12);
      return {
        templateId: 'square_p',
        text: `Квадратный участок ${world.placeIn}: сторона ${a} м. Чему равен периметр забора в метрах?`,
        answer: 4 * a,
        hint: `Периметр — сумма всех сторон. У квадрата они равны.`,
        hints: [
          `Сколько сторон у квадрата?`,
          `Можно сложить ${a} четыре раза или умножить на 4.`,
        ],
        explanation: `P = 4 × ${a} = ${4 * a} м.`,
        alternativeSolutions: [`${a} + ${a} + ${a} + ${a} = ${4 * a}.`],
      };
    },
    () => {
      const a = random(4, 10);
      const b = random(3, 9);
      return {
        templateId: 'rect_p_easy',
        text: `Прямоугольная рамка ${a} см на ${b} см. Чему равен периметр (см)?`,
        answer: 2 * (a + b),
        hint: `Периметр — сумма всех сторон.`,
        hints: [
          `Две длины ${a} и две ширины ${b}.`,
          `P = 2 × (${a} + ${b}).`,
        ],
        explanation: `P = 2 × (${a} + ${b}) = ${2 * (a + b)} см.`,
      };
    },
    () => {
      return {
        templateId: 'right_angle_deg',
        text: `Сколько градусов в прямом угле?`,
        answer: 90,
        hint: `Прямой угол — как угол у квадрата или у буквы «Г».`,
        hints: [
          `Развёрнутый угол — 180°. Прямой — его половина.`,
          `Вспомни: прямой угол обозначают маленьким квадратиком.`,
        ],
        explanation: `Прямой угол равен 90°.`,
        method: `Запомни опорные углы: прямой 90°, развёрнутый 180°, полный оборот 360°.`,
      };
    },
    () => {
      const a = random(5, 12);
      const b = random(5, 12);
      const minC = Math.abs(a - b) + 1;
      const maxC = a + b - 1;
      const c = random(minC, Math.min(maxC, 16));
      return {
        templateId: 'triangle_p',
        text: `Треугольник со сторонами ${a} см, ${b} см и ${c} см. Чему равен периметр (см)?`,
        answer: a + b + c,
        hint: `Периметр треугольника — сумма трёх сторон.`,
        hints: [
          `Сложи все три длины.`,
          `${a} + ${b} + ${c}.`,
        ],
        explanation: `P = ${a} + ${b} + ${c} = ${a + b + c} см.`,
        method: `Периметр многоугольника — сумма длин всех сторон.`,
      };
    },
  ];

  const tier2: TemplateFn[] = [
    () => {
      const a = random(12, 28);
      const b = random(8, 19);
      return {
        templateId: 'rect_p',
        text: `Прямоугольник ${a} м × ${b} м. Периметр (м)?`,
        answer: 2 * (a + b),
        hint: `Две длины и две ширины.`,
        hints: [
          `Какие стороны попарно равны?`,
          `P = 2 × (длина + ширина).`,
        ],
        explanation: `P = 2 × (${a} + ${b}) = ${2 * (a + b)} м.`,
        method: `Периметр прямоугольника: P = 2 × (длина + ширина). Проверь сложением всех четырёх сторон.`,
      };
    },
    () => {
      const a = random(12, 25);
      return {
        templateId: 'square_s',
        text: `Квадрат со стороной ${a} см. Площадь (см²)?`,
        answer: a * a,
        hint: `Площадь квадрата — сторона на сторону.`,
        hints: [
          `Сколько одинаковых клеточек 1 см в ряду? А рядов?`,
          `S = ${a} × ${a}.`,
        ],
        explanation: `S = ${a} × ${a} = ${a * a} см².`,
      };
    },
    () => {
      const a = random(12, 30);
      const b = random(8, 20);
      return {
        templateId: 'carpet_s',
        text: `Ковёр ${a} дм на ${b} дм. Какая у него площадь (дм²)?`,
        answer: a * b,
        hint: `Площадь прямоугольника — произведение сторон.`,
        hints: [
          `Единица ответа — квадратные дециметры.`,
          `S = ${a} × ${b}.`,
        ],
        explanation: `S = ${a} × ${b} = ${a * b} дм².`,
      };
    },
    () => {
      const a = random(4, 12);
      const tiles = a * a;
      return {
        templateId: 'square_tiles',
        text: `Квадратный пол со стороной ${a} м выкладывают плитками 1 м × 1 м. Сколько плиток нужно?`,
        answer: tiles,
        hint: `Число плиток равно площади пола в квадратных метрах.`,
        hints: [
          `В одном ряду ${a} плиток.`,
          `Таких рядов тоже ${a}.`,
        ],
        explanation: `${a} × ${a} = ${tiles} плиток.`,
      };
    },
    () => {
      const a = random(8, 16);
      const b = random(5, 12);
      return {
        templateId: 'ribbon_p',
        text: `Лентой обвязывают прямоугольную коробку ${a} дм × ${b} дм по периметру один раз. Сколько дециметров ленты нужно?`,
        answer: 2 * (a + b),
        hint: `Нужна длина границы — периметр.`,
        hints: [
          `Это не площадь: лента идёт по краю.`,
          `P = 2 × (${a} + ${b}).`,
        ],
        explanation: `P = 2 × (${a} + ${b}) = ${2 * (a + b)} дм.`,
      };
    },
    () => {
      const width = random(4, 12);
      const times = random(2, 5);
      const length = width * times;
      return {
        templateId: 'rect_times_side',
        text: `Ширина прямоугольника ${width} м, длина в ${times} ${timesRaz(times)} больше ширины. Чему равна площадь (м²)?`,
        answer: width * length,
        hint: `Сначала найди длину, потом площадь.`,
        hints: [
          `Длина: ${width} × ${times}.`,
          `S = ширина × длина.`,
        ],
        explanation: `Длина ${width} × ${times} = ${length} м. S = ${width} × ${length} = ${width * length} м².`,
        method: `По мотивам задач, где одна сторона задана через другую.`,
      };
    },
    () => {
      let base = random(4, 16);
      let height = random(4, 14);
      if ((base * height) % 2 !== 0) height += 1;
      const s = (base * height) / 2;
      return {
        templateId: 'triangle_s',
        text: `Треугольник с основанием ${base} см и высотой ${height} см. Площадь (см²)?`,
        answer: s,
        hint: `Площадь треугольника — половина произведения основания и высоты.`,
        hints: [
          `Сначала найди ${base} × ${height}.`,
          `Потом раздели пополам.`,
        ],
        explanation: `S = (${base} × ${height}) : 2 = ${base * height} : 2 = ${s} см².`,
        method: `S треугольника = (основание × высота) : 2. Проверь, что произведение чётное.`,
      };
    },
    () => {
      const r = random(2, 6);
      const s = 3 * r * r;
      return {
        templateId: 'circle_s',
        text: `Круг радиусом ${r} см. Площадь (см²)? Считай π ≈ 3.`,
        answer: s,
        hint: `Площадь круга — π × радиус × радиус.`,
        hints: [
          `Сначала квадрат радиуса: ${r} × ${r}.`,
          `Затем умножь на 3.`,
        ],
        explanation: `S = 3 × ${r} × ${r} = 3 × ${r * r} = ${s} см².`,
        method: `S круга = πr². В этих задачах бери π ≈ 3.`,
      };
    },
    () => {
      const base = random(6, 14);
      const height = random(4, 12);
      return {
        templateId: 'parallelogram_s',
        text: `Параллелограмм: основание ${base} см, высота к нему ${height} см. Площадь (см²)?`,
        answer: base * height,
        hint: `Площадь параллелограмма — основание на высоту.`,
        hints: [
          `Высота перпендикулярна основанию, это не косая сторона.`,
          `S = ${base} × ${height}.`,
        ],
        explanation: `S = ${base} × ${height} = ${base * height} см².`,
        method: `S параллелограмма = основание × высота.`,
      };
    },
    () => {
      const a = random(2, 8) * 10;
      const adj = 180 - a;
      return {
        templateId: 'adjacent_angle',
        text: `Два смежных угла. Один равен ${a}°. Чему равен второй (в градусах)?`,
        answer: adj,
        hint: `Смежные углы вместе составляют развёрнутый угол.`,
        hints: [
          `Развёрнутый угол — 180°.`,
          `Второй угол: 180 − ${a}.`,
        ],
        explanation: `180 − ${a} = ${adj}°.`,
        method: `Смежные углы в сумме 180°. Один известен — вычти его из 180.`,
      };
    },
  ];

  const tier3: TemplateFn[] = [
    () => {
      const a = random(6, 18);
      const b = random(4, 12);
      return {
        templateId: 'rect_s',
        text: `Площадка ${a} м на ${b} м. Площадь (м²)?`,
        answer: a * b,
        hint: `Площадь прямоугольника — длина × ширина.`,
        hints: [
          `Это не периметр: периметр измеряют в метрах, площадь — в квадратных.`,
          `S = ${a} × ${b}.`,
        ],
        explanation: `S = ${a} × ${b} = ${a * b} м².`,
      };
    },
    () => {
      const path = random(2, 3);
      const innerA = random(6, 16);
      const innerB = random(4, 12);
      const a = innerA + 2 * path;
      const b = innerB + 2 * path;
      const frame = a * b - innerA * innerB;
      return {
        templateId: 'frame_area',
        text: `Прямоугольный двор ${a} м × ${b} м. По краю дорожка шириной ${path} м. Площадь дорожки (м²)?`,
        answer: frame,
        hint: `Площадь рамки = площадь большого прямоугольника минус площадь внутреннего.`,
        hints: [
          `Внутренний прямоугольник: стороны меньше на ${2 * path} м.`,
          `S_дорожки = ${a}×${b} − ${innerA}×${innerB}.`,
        ],
        explanation: `Внутри ${innerA} × ${innerB} = ${innerA * innerB}. Снаружи ${a * b}. Дорожка: ${a * b} − ${innerA * innerB} = ${frame} м².`,
        method: `Составная задача: найди обе площади, затем вычти. Периметр здесь не нужен.`,
      };
    },
    () => {
      const a = random(8, 16);
      const b = random(6, 14);
      const side = random(2, Math.min(a, b) - 1);
      const rest = a * b - side * side;
      return {
        templateId: 'cut_square',
        text: `Из прямоугольника ${a} см × ${b} см вырезали квадрат со стороной ${side} см. Площадь оставшейся части (см²)?`,
        answer: rest,
        hint: `Найди обе площади, затем вычти площадь квадрата.`,
        hints: [
          `Площадь прямоугольника: ${a} × ${b}.`,
          `Площадь квадрата: ${side} × ${side}. Остаток — разность.`,
        ],
        explanation: `Прямоугольник ${a * b} см², квадрат ${side * side} см². Осталось ${rest} см².`,
        method: `Составная задача: площадь остатка = площадь целого минус площадь вырезанного.`,
      };
    },
    () => {
      const a1 = random(6, 14);
      const b1 = random(4, 10);
      const a2 = random(5, 12);
      const b2 = random(3, 9);
      const s = a1 * b1 + a2 * b2;
      return {
        templateId: 'two_plots',
        text: `Две площадки: ${a1} м × ${b1} м и ${a2} м × ${b2} м. Какая площадь у них вместе (м²)?`,
        answer: s,
        hint: `Найди площадь каждой, потом сложи.`,
        hints: [
          `Первая: ${a1} × ${b1}.`,
          `Вторая: ${a2} × ${b2}. Сложи площади.`,
        ],
        explanation: `${a1 * b1} + ${a2 * b2} = ${s} м².`,
      };
    },
    () => {
      const inner = random(6, 14);
      const path = random(1, 3);
      const outer = inner + 2 * path;
      const frame = outer * outer - inner * inner;
      return {
        templateId: 'square_path',
        text: `Квадратная клумба со стороной ${inner} м окружена дорожкой шириной ${path} м. Площадь дорожки (м²)?`,
        answer: frame,
        hint: `Площадь рамки = большой квадрат минус клумба.`,
        hints: [
          `Сторона большого квадрата: ${inner} + ${path} + ${path} = ${outer} м.`,
          `S_дорожки = ${outer}×${outer} − ${inner}×${inner}.`,
        ],
        explanation: `Снаружи ${outer * outer} м², клумба ${inner * inner} м². Дорожка ${frame} м².`,
      };
    },
    () => {
      const room = random(6, 14);
      const extra = random(4, 12);
      const hall = room * 2 + extra;
      return {
        templateId: 'rooms_chain',
        text: `Площадь детской ${room} м², спальни — в 2 раза больше. Зал на ${extra} м² больше спальни. Какова площадь зала (м²)?`,
        answer: hall,
        hint: `Иди по цепочке: сначала спальня, потом зал.`,
        hints: [
          `Спальня: ${room} × 2.`,
          `Зал: спальня + ${extra}.`,
        ],
        explanation: `Спальня ${room * 2} м². Зал ${room * 2} + ${extra} = ${hall} м².`,
        method: `По мотивам составных задач на площади комнат: два шага подряд.`,
      };
    },
    () => {
      const w = random(2, 8) * 10;
      const times = random(2, 4);
      const length = w * times;
      const sotka = (w * length) / 100;
      return {
        templateId: 'sotka_garden',
        text: `Прямоугольный сад: ширина ${w} м, длина в ${times} ${timesRaz(times)} больше ширины. Сколько соток занимает сад?`,
        answer: sotka,
        hint: `Сначала площадь в квадратных метрах, потом переведи в сотки: 1 сотка = 100 м².`,
        hints: [
          `Длина ${w} × ${times} = ${length} м. Площадь ${w} × ${length} м².`,
          `Раздели квадратные метры на 100.`,
        ],
        explanation: `S = ${w} × ${length} = ${w * length} м². ${w * length} : 100 = ${sotka} соток.`,
        method: `По мотивам задач на площадь участка в сотках.`,
      };
    },
    () => {
      let top = random(4, 10);
      let bottom = random(top + 2, top + 10);
      let height = random(4, 12);
      if (((top + bottom) * height) % 2 !== 0) height += 1;
      const s = ((top + bottom) * height) / 2;
      return {
        templateId: 'trapezoid_s',
        text: `Трапеция: основания ${top} см и ${bottom} см, высота ${height} см. Площадь (см²)?`,
        answer: s,
        hint: `Площадь трапеции — полусумма оснований, умноженная на высоту.`,
        hints: [
          `Сложи основания: ${top} + ${bottom}.`,
          `Умножь сумму на высоту и раздели пополам.`,
        ],
        explanation: `S = (${top} + ${bottom}) × ${height} : 2 = ${(top + bottom) * height} : 2 = ${s} см².`,
        method: `S трапеции = (a + b) × h : 2, где a и b — основания.`,
      };
    },
    () => {
      let d1 = random(4, 16);
      let d2 = random(6, 18);
      if ((d1 * d2) % 2 !== 0) d2 += 1;
      const s = (d1 * d2) / 2;
      return {
        templateId: 'rhombus_s',
        text: `Ромб с диагоналями ${d1} см и ${d2} см. Площадь (см²)?`,
        answer: s,
        hint: `Площадь ромба — половина произведения диагоналей.`,
        hints: [
          `Перемножь диагонали: ${d1} × ${d2}.`,
          `Раздели пополам.`,
        ],
        explanation: `S = (${d1} × ${d2}) : 2 = ${d1 * d2} : 2 = ${s} см².`,
        method: `S ромба = (d₁ × d₂) : 2.`,
      };
    },
    () => {
      const a = random(2, 8);
      const b = random(2, 8);
      const c = random(2, 8);
      return {
        templateId: 'box_volume',
        text: `Прямоугольный параллелепипед ${a} см × ${b} см × ${c} см. Объём (см³)?`,
        answer: a * b * c,
        hint: `Объём прямоугольного параллелепипеда — произведение трёх измерений.`,
        hints: [
          `Сначала площадь основания: ${a} × ${b}.`,
          `Затем умножь на высоту ${c}.`,
        ],
        explanation: `V = ${a} × ${b} × ${c} = ${a * b * c} см³.`,
        method: `V прямоугольного параллелепипеда = длина × ширина × высота.`,
      };
    },
    () => {
      const r = random(2, 7);
      const p = 6 * r;
      return {
        templateId: 'circle_p',
        text: `Окружность радиусом ${r} см. Длина окружности (см)? Считай π ≈ 3.`,
        answer: p,
        hint: `Длина окружности — 2 × π × радиус.`,
        hints: [
          `π ≈ 3, поэтому 2 × 3 = 6.`,
          `Умножь 6 на радиус ${r}.`,
        ],
        explanation: `C = 2 × 3 × ${r} = ${p} см.`,
        method: `Длина окружности C = 2πr. Здесь π ≈ 3, значит C = 6r.`,
      };
    },
  ];

  const tier4: TemplateFn[] = [
    () => {
      const a = random(6, 16);
      const b = random(4, 12);
      const s = a * b;
      return {
        templateId: 'find_side',
        text: `Площадь прямоугольника ${s} см², одна сторона ${b} см. Другая сторона (см)?`,
        answer: a,
        hint: `Сторону находят обратным действием к площади.`,
        hints: [
          `Площадь уже есть. Что сделать с ${s} и ${b}?`,
          `Сторона = площадь : известная сторона.`,
        ],
        explanation: `${s} : ${b} = ${a} см. Проверка: ${a} × ${b} = ${s}.`,
      };
    },
    () => {
      const a = random(8, 20);
      const p = 4 * a;
      return {
        templateId: 'square_from_p',
        text: `Периметр квадрата ${p} м. Чему равна площадь (м²)?`,
        answer: a * a,
        hint: `Сначала сторону из периметра, потом площадь.`,
        hints: [
          `Сторона квадрата — периметр, делённый на 4.`,
          `Затем сторону умножь на себя.`,
        ],
        explanation: `Сторона ${p} : 4 = ${a} м. S = ${a} × ${a} = ${a * a} м².`,
      };
    },
    () => {
      const a = random(8, 20);
      const b = random(4, 15);
      const p = 2 * (a + b);
      return {
        templateId: 'rect_from_p',
        text: `Периметр прямоугольника ${p} см, одна сторона ${a} см. Другая сторона (см)?`,
        answer: b,
        hint: `Длина и ширина вместе — это половина периметра.`,
        hints: [
          `Полупериметр: ${p} : 2.`,
          `Из этой суммы вычти известную сторону ${a}.`,
        ],
        explanation: `${p} : 2 = ${a + b}. Другая сторона ${a + b} − ${a} = ${b} см.`,
        method: `Из периметра прямоугольника: P = 2 × (a + b), поэтому a + b = P : 2.`,
      };
    },
    () => {
      const a = random(6, 16);
      const b = random(4, 12);
      const s = a * b;
      const p = 2 * (a + b);
      return {
        templateId: 'p_from_s_side',
        text: `Площадь прямоугольника ${s} м², одна сторона ${a} м. Чему равен периметр (м)?`,
        answer: p,
        hint: `Сначала найди вторую сторону из площади, потом периметр.`,
        hints: [
          `Вторая сторона: ${s} : ${a}.`,
          `P = 2 × (известная + найденная).`,
        ],
        explanation: `${s} : ${a} = ${b} м. P = 2 × (${a} + ${b}) = ${p} м.`,
      };
    },
    () => {
      const k = random(2, 5);
      const n = random(3, 8);
      const m = random(3, 8);
      const a = k * n;
      const b = k * m;
      const count = n * m;
      return {
        templateId: 'how_many_squares',
        text: `Сколько квадратов со стороной ${k} см поместится на прямоугольнике ${a} см × ${b} см без наложений и зазоров?`,
        answer: count,
        hint: `Узнай, сколько квадратов в одном ряду и сколько рядов.`,
        hints: [
          `Вдоль стороны ${a} см: ${a} : ${k}.`,
          `Вдоль стороны ${b} см: ${b} : ${k}. Перемножь.`,
        ],
        explanation: `${a} : ${k} = ${n}, ${b} : ${k} = ${m}. ${n} × ${m} = ${count}.`,
        alternativeSolutions: [`Площадь прямоугольника ${a * b}, площадь квадрата ${k * k}. ${a * b} : ${k * k} = ${count}.`],
      };
    },
    () => {
      const a = random(3, 10);
      const p = 6 * a;
      return {
        templateId: 'two_squares_rect',
        text: `Из двух одинаковых квадратов со стороной ${a} см сложили прямоугольник. Чему равен периметр этого прямоугольника (см)?`,
        answer: p,
        hint: `Прямоугольник получится со сторонами ${a} см и ${2 * a} см.`,
        hints: [
          `Длина — две стороны квадрата: ${2 * a} см, ширина — ${a} см.`,
          `P = 2 × (${2 * a} + ${a}).`,
        ],
        explanation: `Стороны ${2 * a} см и ${a} см. P = 2 × ${3 * a} = ${p} см.`,
        method: `По мотивам задач на составление прямоугольника из квадратов.`,
      };
    },
    () => {
      const r = [2, 3, 4, 5, 6][random(0, 4)];
      const s = 3 * r * r;
      return {
        templateId: 'circle_from_s',
        text: `Площадь круга ${s} см² (π ≈ 3). Найди радиус (см).`,
        answer: r,
        hint: `Из S = 3 × r × r найди r × r, потом r.`,
        hints: [
          `r² = ${s} : 3.`,
          `Какое число в квадрате даёт ${s / 3}?`,
        ],
        explanation: `r² = ${s} : 3 = ${r * r}. r = ${r} см, потому что ${r} × ${r} = ${r * r}.`,
        method: `Из площади круга: r² = S : π. Здесь π ≈ 3. Подбери r проверкой.`,
      };
    },
    () => {
      let base = random(6, 16);
      if (base % 2 !== 0) base += 1;
      const height = random(4, 12);
      const s = (base * height) / 2;
      return {
        templateId: 'triangle_find_h',
        text: `Площадь треугольника ${s} см², основание ${base} см. Высота к этому основанию (см)?`,
        answer: height,
        hint: `Из S = (основание × высота) : 2 вырази высоту.`,
        hints: [
          `Удвой площадь: ${s} × 2.`,
          `Раздели на основание ${base}.`,
        ],
        explanation: `Высота = (${s} × 2) : ${base} = ${s * 2} : ${base} = ${height} см.`,
        method: `h = 2S : a. Проверка: (a × h) : 2 снова даёт площадь.`,
      };
    },
    () => {
      const a = random(2, 6);
      return {
        templateId: 'cube_volume',
        text: `Куб с ребром ${a} см. Объём (см³)?`,
        answer: a * a * a,
        hint: `Объём куба — ребро умножить на себя три раза.`,
        hints: [
          `Сначала площадь грани: ${a} × ${a}.`,
          `Затем умножь на третье ребро ${a}.`,
        ],
        explanation: `V = ${a} × ${a} × ${a} = ${a * a * a} см³.`,
        method: `V куба = a³. Это частный случай прямоугольного параллелепипеда.`,
      };
    },
    () => {
      const a = random(4, 12);
      const b = random(3, 10);
      return {
        templateId: 'parallelogram_p',
        text: `Параллелограмм со сторонами ${a} см и ${b} см. Периметр (см)?`,
        answer: 2 * (a + b),
        hint: `У параллелограмма противоположные стороны равны.`,
        hints: [
          `Две стороны по ${a} и две по ${b}.`,
          `P = 2 × (${a} + ${b}).`,
        ],
        explanation: `P = 2 × (${a} + ${b}) = ${2 * (a + b)} см.`,
        method: `Периметр параллелограмма считают как у прямоугольника: 2 × (a + b).`,
      };
    },
  ];

  const byTier = { 1: tier1, 2: tier2, 3: tier3, 4: tier4 };
  return withMeta(topic, tier, pickTemplate(byTier[tier], excludeTemplateId));
}
