/** Текст для озвучки: без эмодзи и разметки, знаки действий — словами. */

const EMOJI =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;

export function toSpokenRussian(raw: string): string {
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

  text = text.replace(/см²|см2/gi, ' квадратных сантиметров');
  text = text.replace(/м²|м2/gi, ' квадратных метров');
  text = text.replace(/км\/ч/gi, ' километров в час');
  text = text.replace(/см³|см3/gi, ' кубических сантиметров');
  text = text.replace(/\bсм\b/gi, ' сантиметров');
  text = text.replace(/№/g, 'номер ');
  text = text.replace(/\?/g, '.');
  text = text.replace(/!+/g, '.');
  text = text.replace(/[<>]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}
