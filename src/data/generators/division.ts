import { AdaptiveQuestion, Theme, Tier } from '../../types';
import { daysWord, formatFrac, hoursWord, N, pickTemplate, random, ruCount, TemplateFn, withMeta, worldFlavor } from './common';

export function generateDivisionQuestion(
  tier: Tier,
  excludeTemplateId?: string | null,
  theme: Theme = 'minecraft'
): AdaptiveQuestion {
  const topic = 'division_2digit' as const;
  const world = worldFlavor(theme);

  const tier1: TemplateFn[] = [
    () => {
      const divisor = random(11, 25);
      const quotient = random(2, 9);
      const dividend = divisor * quotient;
      return {
        templateId: 'oral_colon',
        text: `Вычисли: ${dividend} : ${divisor}`,
        answer: quotient,
        hint: `Какое число умножить на ${divisor}, чтобы получить ${dividend}?`,
        hints: [
          `Деление — обратное умножению. Что неизвестно: множитель?`,
          `${divisor} × ? = ${dividend}`,
        ],
        explanation: `${divisor} × ${quotient} = ${dividend}, значит ${dividend} : ${divisor} = ${quotient}.`,
      };
    },
  ];

  const tier2: TemplateFn[] = [
    () => {
      const divisor = random(12, 45);
      const quotient = random(11, 99);
      const dividend = divisor * quotient;
      return {
        templateId: 'column_colon',
        text: `Реши столбиком: ${dividend} : ${divisor}`,
        answer: quotient,
        hint: `Сначала первое неполное делимое — сколько цифр в частном?`,
        hints: [
          `Сравни ${divisor} с началом числа ${dividend}. Хватает ли?`,
          `Пробную цифру подбери по округлению делителя.`,
        ],
        explanation: `${dividend} : ${divisor} = ${quotient}. Проверка: ${quotient} × ${divisor} = ${dividend}.`,
        method: `Деление столбиком: подбирай цифры частного, умножай и вычитай. В конце проверь умножением.`,
      };
    },
    () => {
      const bags = random(4, 12);
      const each = random(8, 25);
      const total = each * bags;
      return {
        templateId: 'bags_floor',
        text: `В ${bags} одинаковых мешках ${total} кг. Сколько кг в одном мешке?`,
        answer: each,
        hint: `Ищем массу одной равной части.`,
        hints: [
          `Мешки одинаковые. Что сделать с общей массой?`,
          `${total} : ${bags} = ?`,
        ],
        explanation: `${total} : ${bags} = ${each} кг в одном мешке.`,
        method: `Равные части: общая величина делится на число частей. Проверка: масса одного × число мешков.`,
      };
    },
    () => {
      const meters = random(12, 40);
      const rolls = random(3, 9);
      const total = meters * rolls;
      return {
        templateId: 'fabric_rolls',
        text: `Из ${total} м ткани сшили ${rolls} одинаковых рулонов. Сколько метров в одном рулоне?`,
        answer: meters,
        hint: `Рулоны одинаковые — ищем одну часть.`,
        hints: [
          `Что известно: всего метров и число рулонов.`,
          `${total} : ${rolls} = ?`,
        ],
        explanation: `${total} : ${rolls} = ${meters} м в одном рулоне.`,
      };
    },
    () => {
      const kids = random(3, 9);
      const each = random(4, 12);
      const total = kids * each;
      return {
        templateId: 'share_story',
        text: `${ruCount(total, N.sticker)} раздали поровну ${ruCount(kids, N.kid)}. Сколько наклеек получил каждый?`,
        answer: each,
        hint: `Поровну — делим целое на число частей.`,
        hints: [
          `Что известно: всего наклеек и число детей.`,
          `${total} : ${kids} = ?`,
        ],
        explanation: `${total} : ${kids} = ${each}.`,
      };
    },
    () => {
      const perPack = random(4, 9);
      const packs = random(3, 9);
      const total = perPack * packs;
      return {
        templateId: 'packs_exact',
        text: `${ruCount(total, { one: 'фломастер', few: 'фломастера', many: 'фломастеров' })} кладут в пачки по ${perPack}. Сколько пачек получится?`,
        answer: packs,
        hint: `Ищем, сколько раз ${perPack} укладывается в ${total}.`,
        hints: [
          `Деление показывает число равных групп.`,
          `${total} : ${perPack} = ?`,
        ],
        explanation: `${total} : ${perPack} = ${ruCount(packs, N.pack)}.`,
      };
    },
    () => {
      const apples = random(12, 28);
      const plums = random(6, 16);
      const cherries = random(8, 22);
      const total = apples + plums + cherries;
      return {
        templateId: 'plant_rest',
        text: `В саду посадили ${ruCount(apples, N.appleTree)}, ${ruCount(plums, N.plumTree)} и несколько вишен. Всего ${ruCount(total, N.tree)}. Сколько посадили вишен?`,
        answer: cherries,
        hint: `Из общего числа вычти уже известные деревья.`,
        hints: [
          `Яблони и сливы вместе: ${apples} + ${plums}.`,
          `Вишни — это остаток: ${total} минус эта сумма.`,
        ],
        explanation: `${apples} + ${plums} = ${apples + plums}. ${total} − ${apples + plums} = ${cherries}.`,
        method: `Целое минус известные части.`,
      };
    },
    () => {
      const trucks = random(2, 5);
      const perTrip = random(2, 4);
      const trips = random(3, 8);
      const harvest = trucks * perTrip * trips;
      return {
        templateId: 'harvest_trips',
        text: `${ruCount(trucks, N.machine)} за один рейс перевозят по ${perTrip} т зерна. Урожай — ${harvest} т. За сколько рейсов увезут всё?`,
        answer: trips,
        hint: `Сначала узнай, сколько тонн увозят за один рейс все машины вместе.`,
        hints: [
          `За рейс все машины: ${trucks} × ${perTrip} т.`,
          `Число рейсов = весь урожай : столько тонн.`,
        ],
        explanation: `За рейс ${trucks} × ${perTrip} = ${trucks * perTrip} т. ${harvest} : ${trucks * perTrip} = ${trips}.`,
        method: `Сначала производительность рейса, затем число рейсов. Урожай в десятках тонн — масштаб школьного хозяйства.`,
      };
    },
    () => {
      const each = random(6, 18);
      const boxes = random(4, 12);
      const total = each * boxes;
      return {
        templateId: 'unknown_groups',
        text: `${ruCount(total, N.notebook)} разложили по ${each} в пачку. Сколько пачек получилось?`,
        answer: boxes,
        hint: `Ищем число одинаковых групп.`,
        hints: [
          `Что повторяется: ${each} тетрадей в пачке.`,
          `${total} : ${each} = ?`,
        ],
        explanation: `${total} : ${each} = ${ruCount(boxes, N.pack)}.`,
      };
    },
  ];

  const tier3: TemplateFn[] = [
    () => {
      const bags = random(5, 15);
      const each = random(8, 25);
      const total = each * bags;
      return {
        templateId: 'bags',
        text: `В ${bags} одинаковых мешках ${total} кг. Сколько кг в одном?`,
        answer: each,
        hint: `Ищем массу одной равной части.`,
        hints: [
          `Что общее: мешки одинаковые. Что делать с общей массой?`,
          `Раздели целое на число частей.`,
        ],
        explanation: `${total} : ${bags} = ${each} кг в одном мешке.`,
      };
    },
    () => {
      const v = random(40, 90);
      const t = random(2, 6);
      const s = v * t;
      return {
        templateId: 'speed',
        text: `Герой проехал ${s} км за ${t} ${hoursWord(t)}. Скорость (км/ч)?`,
        answer: v,
        hint: `Скорость — путь за один час.`,
        hints: [
          `Известны путь и время. Какое действие?`,
          `${s} : ${t} = ?`,
        ],
        explanation: `${s} : ${t} = ${v} км/ч.`,
      };
    },
    () => {
      const price = random(15, 60);
      const bought = random(3, 8);
      const spent = price * bought;
      const had = spent + random(20, 80);
      const left = had - spent;
      return {
        templateId: 'buy_left',
        text: `Было ${had} рублей. Купили ${bought} одинаковых вещей по ${price} рублей. Сколько рублей осталось?`,
        answer: left,
        hint: `Сначала расход, потом остаток.`,
        hints: [
          `Сколько всего потратили: ${bought} × ${price}?`,
          `Остаток = было − израсходовали.`,
        ],
        explanation: `${bought} × ${price} = ${spent}. ${had} − ${spent} = ${left} рублей.`,
        method: `Составная задача в 2 действия: сначала умножение (покупка), затем вычитание (остаток).`,
      };
    },
    () => {
      const perBox = random(4, 12);
      const boxes = random(3, 9);
      const leftover = random(1, perBox - 1);
      const total = perBox * boxes + leftover;
      return {
        templateId: 'leftover',
        text: `${ruCount(total, N.pencil)} кладут в пеналы по ${perBox}. Сколько карандашей останется лишними?`,
        answer: leftover,
        hint: `Ищем остаток при делении, не число полных пеналов.`,
        hints: [
          `Сколько полных групп по ${perBox} умещается в ${total}?`,
          `После полных пеналов что останется?`,
        ],
        explanation: `${perBox} × ${boxes} = ${perBox * boxes}, остаток ${total} − ${perBox * boxes} = ${leftover}.`,
        method: `Деление с остатком: спрашивают остаток, а не частное.`,
      };
    },
    () => {
      const perBoxKg = [10, 20, 25, 50][random(0, 3)];
      const centners = random(2, 12);
      const totalKg = centners * 100;
      const boxes = totalKg / perBoxKg;
      return {
        templateId: 'mass_boxes',
        text: `Привезли ${centners} ц крупы и разложили по ${perBoxKg} кг в ящик. Сколько ящиков понадобилось?`,
        answer: boxes,
        hint: `Сначала переведи центнеры в килограммы.`,
        hints: [
          `1 ц = 100 кг, значит ${centners} ц = ${totalKg} кг.`,
          `Теперь ${totalKg} : ${perBoxKg}.`,
        ],
        explanation: `${centners} ц = ${totalKg} кг. ${totalKg} : ${perBoxKg} = ${boxes}.`,
        method: `Переведи единицы, затем раздели на массу одной тары.`,
      };
    },
    () => {
      const price = random(8, 25);
      const count = random(3, 9);
      const spent = price * count;
      const had = spent + random(10, 90);
      const left = had - spent;
      return {
        templateId: 'shop_change',
        text: `Дали ${ruCount(had, N.ruble)} за ${ruCount(count, N.notebook)} по ${ruCount(price, N.ruble)}. Сколько рублей сдачи?`,
        answer: left,
        hint: `Сначала стоимость покупки, потом сдача.`,
        hints: [
          `Покупка: ${count} × ${price}.`,
          `Сдача = дали − стоимость.`,
        ],
        explanation: `${count} × ${price} = ${spent}. ${had} − ${spent} = ${ruCount(left, N.ruble)}.`,
      };
    },
    () => {
      const perBox = random(3, 8);
      const leftoverBoxes = random(2, 5);
      const sold = random(3, 9);
      const remainingKg = leftoverBoxes * perBox;
      const totalBoxes = sold + leftoverBoxes;
      return {
        templateId: 'sold_boxes',
        text: `Было ${ruCount(totalBoxes, N.box)} по ${perBox} кг. После продажи осталось ${remainingKg} кг. Сколько ящиков продали?`,
        answer: sold,
        hint: `Сначала узнай, сколько ящиков осталось, потом вычти из исходного числа.`,
        hints: [
          `Оставшиеся ящики: ${remainingKg} : ${perBox}.`,
          `Проданные = было − осталось.`,
        ],
        explanation: `Осталось ${remainingKg} : ${perBox} = ${leftoverBoxes} ящ. Продали ${totalBoxes} − ${leftoverBoxes} = ${sold}.`,
        method: `Массу остатка переведи в число ящиков.`,
      };
    },
    () => {
      const days1 = random(5, 10);
      const rate = random(2, 6);
      const days2 = random(days1 + 2, days1 + 8);
      const total1 = rate * days1;
      const total2 = rate * days2;
      return {
        templateId: 'daily_norm_days',
        text: `За ${days1} ${daysWord(days1)} израсходовали ${total1} кг крупы. На сколько дней при той же норме хватит ${total2} кг?`,
        answer: days2,
        hint: `Сначала найди расход за один день, потом новое число дней.`,
        hints: [
          `Дневная норма: ${total1} : ${days1}.`,
          `Теперь ${total2} раздели на эту норму.`,
        ],
        explanation: `${total1} : ${days1} = ${rate} кг в день. ${total2} : ${rate} = ${days2} дн.`,
        method: `Сначала единица времени, затем новое количество.`,
      };
    },
    () => {
      const car = random(18, 36);
      const less = random(6, 14);
      const trailer = car - less;
      const unused = random(40, 90);
      const total = car + trailer + unused;
      return {
        templateId: 'unused_kit',
        text: `В наборе ${ruCount(total, N.part)}. На модель ушло ${car} деталей, а на прицеп — на ${less} меньше. Сколько деталей осталось неиспользованными?`,
        answer: unused,
        hint: `Сначала найди расход на прицеп, потом вычти оба расхода из всего набора.`,
        hints: [
          `На прицеп: ${car} − ${less}.`,
          `Неиспользованные = ${total} − модель − прицеп.`,
        ],
        explanation: `Прицеп ${car} − ${less} = ${trailer}. Израсходовали ${car + trailer}. Осталось ${total} − ${car + trailer} = ${unused}.`,
        method: `«На сколько меньше», затем остаток.`,
      };
    },
  ];

  const tier4: TemplateFn[] = [
    () => {
      const days1 = random(2, 5);
      const speed = random(40, 90);
      const distance1 = speed * days1;
      const days2 = random(days1 + 2, days1 + 6);
      const distance2 = speed * days2;
      return {
        templateId: 'ship_days',
        text: `Теплоход за ${days1} ${daysWord(days1)} прошёл ${distance1} км. За сколько дней он пройдёт ${distance2} км с той же скоростью?`,
        answer: days2,
        hint: `Скорость не меняется — найди её, затем новое время.`,
        hints: [
          `Что общее у двух участков пути?`,
          `Сначала путь : дни, потом новый путь : скорость.`,
        ],
        explanation: `Скорость ${speed} км в день. ${distance2} : ${speed} = ${days2} ${daysWord(days2)}.`,
      };
    },
    () => {
      const hours1 = random(2, 4);
      const speed = random(50, 90);
      const distance1 = speed * hours1;
      const hours2 = random(hours1 + 1, hours1 + 4);
      const distance2 = speed * hours2;
      return {
        templateId: 'train_distance',
        text: `Поезд за ${hours1} ${hoursWord(hours1)} прошёл ${distance1} км. Какой путь за ${hours2} ${hoursWord(hours2)} с той же скоростью?`,
        answer: distance2,
        hint: `Сначала скорость, потом умножение на новое время.`,
        hints: [
          `Какая величина одинаковая?`,
          `Скорость = ${distance1} : ${hours1}. Путь = скорость × ${hours2}.`,
        ],
        explanation: `v = ${speed} км/ч. S = ${speed} × ${hours2} = ${distance2} км.`,
      };
    },
    () => {
      const perBox = random(12, 36);
      const boxes = random(8, 24);
      const leftover = random(3, perBox - 1);
      const total = perBox * boxes + leftover;
      return {
        templateId: 'packing',
        text: `На складе ${total} банок, в ящик входит ${perBox}. Сколько полных ящиков?`,
        answer: boxes,
        hint: `Ищем, сколько раз ${perBox} содержится в ${total}. Остаток не считается.`,
        hints: [
          `Это деление с остатком. Что просят: частное или остаток?`,
          `Полных ящиков — целая часть от ${total} : ${perBox}.`,
        ],
        explanation: `${perBox} × ${boxes} = ${perBox * boxes}, остаток ${leftover}. Ответ: ${boxes}.`,
      };
    },
    () => {
      const small = random(12, 28);
      const times = random(3, 8);
      const large = small * times;
      return {
        templateId: 'times_greater',
        text: `В одном ящике ${ruCount(large, world.loot)}, в другом — ${ruCount(small, world.loot)}. Во сколько раз в первом ящике больше, чем во втором?`,
        answer: times,
        hint: `«Во сколько раз» — деление большего на меньшее, не вычитание.`,
        hints: [
          `Спрашивают не «на сколько», а «во сколько раз».`,
          `${large} : ${small} = ?`,
        ],
        explanation: `${large} : ${small} = ${times}.`,
      };
    },
    () => {
      const price = random(12, 45);
      const count = random(6, 15);
      const paid = price * count;
      return {
        templateId: 'price',
        text: `За ${count} одинаковых вещей заплатили ${paid} рублей. Цена одной?`,
        answer: price,
        hint: `Цена одной — общая сумма, делённая на количество.`,
        hints: [
          `Вещи одинаковые. Как найти одну долю?`,
          `${paid} : ${count} = ?`,
        ],
        explanation: `${paid} : ${count} = ${price} рублей.`,
      };
    },
    () => {
      const workers = random(4, 9);
      const days = random(6, 12);
      const parts = random(15, 40);
      const total = workers * days * parts;
      return {
        templateId: 'work_rate',
        text: `${workers} рабочих за ${days} ${daysWord(days)} сделали ${total} деталей поровну. Сколько деталей делал каждый за день?`,
        answer: parts,
        hint: `Сначала все рабочие-дни, потом деление общей выработки.`,
        hints: [
          `Сколько всего «рабочих дней»?`,
          `${workers} × ${days} = ${workers * days}. Теперь ${total} раздели на это число.`,
        ],
        explanation: `${workers} × ${days} = ${workers * days} человеко-дней. ${total} : ${workers * days} = ${parts}.`,
      };
    },
    () => {
      const sentC = random(2, 7);
      const leftC = 10 - sentC;
      return {
        templateId: 'onion_rest',
        text: `На базе была 1 т лука. ${sentC} ц отправили в столовые, остальное — в магазины. Сколько центнеров ушло в магазины?`,
        answer: leftC,
        hint: `Сначала переведи тонну в центнеры.`,
        hints: [
          `1 т = 10 ц.`,
          `Из 10 ц вычти ${sentC} ц.`,
        ],
        explanation: `1 т = 10 ц. 10 − ${sentC} = ${leftC} ц.`,
        method: `Переведи в одну единицу, затем найди остаток.`,
      };
    },
    () => {
      const days = 10;
      const firstRate = random(6, 10);
      const firstTotal = firstRate * days;
      const extra = random(2, 4);
      const secondTotal = (firstRate + extra) * days;
      return {
        templateId: 'sew_increase',
        text: `За ${days} рабочих дней сшили ${firstTotal} изделий. Потом стали шить на ${extra} изделия в день больше. Сколько изделий сшили за следующие ${days} дней?`,
        answer: secondTotal,
        hint: `Сначала найди, сколько шили за один день вначале.`,
        hints: [
          `Первая норма: ${firstTotal} : ${days}.`,
          `Новая норма больше на ${extra}. Умножь её на ${days}.`,
        ],
        explanation: `${firstTotal} : ${days} = ${firstRate} в день. Новая норма ${firstRate} + ${extra} = ${firstRate + extra}. ${firstRate + extra} × ${days} = ${secondTotal}.`,
        method: `Найди дневную норму, увеличь её, умножь на новые дни.`,
      };
    },
    () => {
      const cases: Array<{ cargo: number; bigTrips: number; smallTrips: number }> = [
        { cargo: 36, bigTrips: 6, smallTrips: 12 },
        { cargo: 48, bigTrips: 4, smallTrips: 12 },
        { cargo: 40, bigTrips: 5, smallTrips: 20 },
        { cargo: 24, bigTrips: 4, smallTrips: 12 },
        { cargo: 60, bigTrips: 6, smallTrips: 12 },
        { cargo: 72, bigTrips: 8, smallTrips: 24 },
      ];
      const c = cases[random(0, cases.length - 1)];
      const bigPer = c.cargo / c.bigTrips;
      const smallPer = c.cargo / c.smallTrips;
      const together = c.cargo / (bigPer + smallPer);
      return {
        templateId: 'together_hauls',
        text: `На стройку нужно привезти ${c.cargo} т кирпича. Большой самосвал вывезет этот груз за ${ruCount(c.bigTrips, N.trip)}, меньший — за ${ruCount(c.smallTrips, N.trip)}. За сколько рейсов они вывезут груз вместе?`,
        answer: together,
        hint: `Найди, сколько тонн везёт каждый за рейс, сложи производительности и раздели груз.`,
        hints: [
          `Большой за рейс: ${c.cargo} : ${c.bigTrips} т, меньший: ${c.cargo} : ${c.smallTrips} т.`,
          `Вместе за рейс — сумма. Груз раздели на эту сумму.`,
        ],
        explanation: `За рейс ${bigPer} + ${smallPer} = ${bigPer + smallPer} т. ${c.cargo} : ${bigPer + smallPer} = ${together}.`,
        method: `Сложение производительностей рейса. Меньший самосвал делает больше рейсов, груз — десятки тонн.`,
      };
    },
    () => {
      const extraH = random(2, 8);
      const h2 = random(4, 10) * extraH;
      const h1 = h2 + extraH;
      const rate = random(6, 14);
      const extra = rate * extraH;
      const first = rate * h1;
      return {
        templateId: 'two_machines_fuel',
        text: `На одном станке работали ${h1} ч, на другом — ${h2} ч. Расход горючего в час одинаковый, на первом израсходовали на ${extra} л больше. Сколько литров израсходовали на первом станке?`,
        answer: first,
        hint: `Разница часов даёт разницу литров. Отсюда расход за час.`,
        hints: [
          `Первый работал на ${extraH} ч дольше. За эти часы как раз ${extra} л.`,
          `Расход в час: ${extra} : ${extraH}. Умножь на ${h1}.`,
        ],
        explanation: `За час ${extra} : ${extraH} = ${rate} л. На первом: ${rate} × ${h1} = ${first} л.`,
        alternativeSolutions: [`На втором ${rate} × ${h2} = ${rate * h2} л. Первый: ${rate * h2} + ${extra} = ${first}.`],
        method: `Разность величин делят на разность времени.`,
      };
    },
    () => {
      const pairs: Array<[number, number, number]> = [
        [3, 6, 2],
        [4, 12, 3],
        [5, 20, 4],
        [8, 24, 6],
        [9, 18, 6],
        [10, 15, 6],
        [6, 6, 3],
        [4, 4, 2],
      ];
      const [a, b, together] = pairs[random(0, pairs.length - 1)];
      const daySum = a === b ? formatFrac(2, a) : `1/${a} + 1/${b}`;
      return {
        templateId: 'work_together',
        text: `Мастер делает работу за ${a} ${daysWord(a)}, ученик — за ${b} ${daysWord(b)}. За сколько дней они сделают ту же работу вместе?`,
        answer: together,
        hint: `За один день вместе они делают сумму дневных частей работы.`,
        hints: [
          `Мастер за день делает 1/${a} работы, ученик — 1/${b}.`,
          `Сложи эти части и узнай, за сколько дней получится целая работа.`,
        ],
        explanation: `За день вместе ${daySum} = ${formatFrac(1, together)}. Тогда вся работа за ${together} ${daysWord(together)}.`,
        method: `Сложение производительностей. Ответ подобран целым. Мастер не медленнее ученика.`,
      };
    },
  ];

  const byTier = { 1: tier1, 2: tier2, 3: tier3, 4: tier4 };
  return withMeta(topic, tier, pickTemplate(byTier[tier], excludeTemplateId));
}
