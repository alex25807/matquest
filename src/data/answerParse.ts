/**
 * Разбор числового ответа из поля квеста.
 * Принимает целое число и обычные школьные единицы: «16», «16 м», «16м», «16 метров».
 */
export function parseWholeAnswer(raw: string): number | null {
  const text = raw.trim().replace(/\u00a0/g, ' ');
  if (!text) return null;

  const normalized = text.replace(',', '.');
  const match = normalized.match(/^([+-]?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;

  const value = Number(match[1]);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    return null;
  }

  const rest = match[2].trim();
  if (!rest) return value;

  const withoutSuperscripts = rest.replace(/[²³]/g, '');
  if (/\d/.test(withoutSuperscripts)) return null;
  if (!/^[a-zа-яёµ/%°.\s]+$/i.test(withoutSuperscripts)) return null;
  return value;
}
