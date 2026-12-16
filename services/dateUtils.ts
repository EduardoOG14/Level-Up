/**
 * Utilidades puras de calendario local y parseo seguro.
 * Garantizan consistencia YYYY-MM-DD en hora local sin dependencias circulares con stores.
 */

export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Devuelve la clave de fecha en formato local YYYY-MM-DD
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Devuelve la clave local YYYY-MM-DD del día calendario anterior
 */
export function getYesterdayDateKey(fromDate: Date = new Date()): string {
  const prev = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() - 1);
  return getLocalDateKey(prev);
}

/**
 * Valida estrictamente formato YYYY-MM-DD
 */
export function isValidDateKey(value?: string | null): value is string {
  return typeof value === 'string' && DATE_KEY_REGEX.test(value.trim());
}

/**
 * Normaliza fechas heredadas (toDateString() / ISO 8601 UTC) a clave local YYYY-MM-DD.
 */
export function normalizeToDateKey(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isValidDateKey(trimmed)) return trimmed;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalDateKey(parsed);
}

/**
 * Compara claves YYYY-MM-DD de forma segura (nunca compara formatos heredados por ASCII).
 */
export function isDateKeyRecentOrAfter(rawCandidate?: string | null, minKey?: string | null): boolean {
  const candidate = normalizeToDateKey(rawCandidate);
  const min = normalizeToDateKey(minKey);
  if (!candidate || !min) return false;
  return candidate >= min;
}

/**
 * Clave de semana local (lunes a domingo) en formato YYYY-Wnn
 */
export function getLocalWeekKey(date: Date = new Date()): string {
  const day = date.getDay();
  const diffToMonday = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.getFullYear(), date.getMonth(), diffToMonday);
  const startOfYear = new Date(monday.getFullYear(), 0, 1);
  const weekNumber = Math.ceil(
    ((monday.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getDay() + 1) / 7
  );
  return `${monday.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
}

/**
 * Parseo defensivo para JSON persistido en AsyncStorage
 */
export function safeParseJson<T>(
  raw: string | null,
  fallback: T,
  validator?: (val: unknown) => val is T
): T {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    if (validator) {
      return validator(parsed) ? parsed : fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}
