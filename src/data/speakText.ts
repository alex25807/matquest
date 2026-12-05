/** Текст для озвучки: без эмодзи и разметки, знаки действий — словами, ударения — только здесь. */

import { hoursWord, ruCount } from './generators/common';
import {
  SpeakEngine,
  applyStressForms,
  applyYoForms,
} from './stressLexicon';

const EMOJI =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

const METER = { one: 'метр', few: 'метра', many: 'метров' };
const KM = { one: 'километр', few: 'километра', many: 'километров' };
const DM = { one: 'дециметр', few: 'дециметра', many: 'дециметров' };
const MM = { one: 'миллиметр', few: 'миллиметра', many: 'миллиметров' };
const KG = { one: 'килограмм', few: 'килограмма', many: 'килограммов' };
const GRAM = { one: 'грамм', few: 'грамма', many: 'граммов' };
const TONNE = { one: 'тонна', few: 'тонны', many: 'тонн' };
const MINUTE = { one: 'минута', few: 'минуты', many: 'минут' };
const SECOND = { one: 'секунда', few: 'секунды', many: 'секунд' };

/** `\b` в JS не считает кириллицу словом, поэтому граница — «не буква». */
const NOT_LETTER = '(?![а-яёa-z0-9])';

function numberedUnit(
  text: string,
  unit: string,
  forms: { one: string; few: string; many: string }
): string {
  const pattern = new RegExp(`(\\d+)\\s*${unit}${NOT_LETTER}`, 'gi');
  return text.replace(pattern, (_, raw: string) => ruCount(Number(raw), forms));
}

function expandUnits(text: string): string {
  let out = text;
  out = out.replace(/км²|км2/gi, ' квадратных километров');
  out = out.replace(/см²|см2/gi, ' квадратных сантиметров');
  out = out.replace(/дм²|дм2/gi, ' квадратных дециметров');
  out = out.replace(/м²|м2/gi, ' квадратных метров');
  out = out.replace(/см³|см3/gi, ' кубических сантиметров');
  out = out.replace(/км\/ч/gi, ' километров в час');
  out = out.replace(/м\/с/gi, ' метров в секунду');
  out = numberedUnit(out, 'см', {
    one: 'сантиметр',
    few: 'сантиметра',
    many: 'сантиметров',
  });
  out = numberedUnit(out, 'км', KM);
  out = numberedUnit(out, 'дм', DM);
  out = numberedUnit(out, 'мм', MM);
  out = numberedUnit(out, 'кг', KG);
  out = numberedUnit(out, 'г', GRAM);
  out = numberedUnit(out, 'т', TONNE);
  out = numberedUnit(out, 'мин', MINUTE);
  out = numberedUnit(out, 'сек', SECOND);
  out = numberedUnit(out, 'с', SECOND);
  out = out.replace(new RegExp(`(\\d+)\\s*ч${NOT_LETTER}`, 'gi'), (_, raw: string) => `${raw} ${hoursWord(Number(raw))}`);
  out = numberedUnit(out, 'м', METER);
  return out;
}

export function toSpokenRussian(raw: string, engine: SpeakEngine = 'browser'): string {
  let text = raw.normalize('NFC');
  text = text.replace(EMOJI, ' ');
  text = text.replace(/```[\s\S]*?```/g, ' ');
  text = text.replace(/[*_~`#]+/g, ' ');
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  text = text.replace(/[×✕✖]/g, ' умножить на ');
  text = text.replace(/[÷]/g, ' разделить на ');
  text = text.replace(/≠/g, ' не равно ');
  text = text.replace(/≤/g, ' меньше или равно ');
  text = text.replace(/≥/g, ' больше или равно ');
  text = text.replace(/[·•]/g, ' умножить на ');

  text = text.replace(/(\d+)\s*[xх]\s*(\d+)/gi, '$1 умножить на $2');
  text = text.replace(/(\d+)\s*\*\s*(\d+)/g, '$1 умножить на $2');
  text = text.replace(/(\d+)\s*\/\s*(\d+)/g, '$1 разделить на $2');
  text = text.replace(/(\d+)\s*:\s*(\d+)(?!\s*ч)/g, (full, a, b) => {
    const left = Number(a);
    const right = Number(b);
    if (left <= 24 && right < 60 && String(b).length === 2) return full;
    return `${a} разделить на ${b}`;
  });

  text = text.replace(/(\d+)\s*=\s*/g, '$1 равно ');
  text = text.replace(/=\s*/g, ' равно ');
  text = text.replace(/[−–—]/g, ' минус ');
  text = text.replace(/(\d+)\s*\+\s*/g, '$1 плюс ');
  text = text.replace(/(\d+)\s*-\s*(\d+)/g, '$1 минус $2');

  text = expandUnits(text);
  text = text.replace(/№/g, 'номер ');
  text = text.replace(/\?/g, '.');
  text = text.replace(/!+/g, '.');
  text = text.replace(/[<>]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();

  text = applyYoForms(text);
  text = applyStressForms(text, engine);
  return text;
}

/** Фраза для кнопки «Проверить голос»: содержит проблемное «отрезали». */
export const VOICE_TEST_PHRASE =
  'Кусок ткани 80 м. От него отрезали одну пятую. Ещё пример: сначала поняли, потом начали, взяли четверть.';
