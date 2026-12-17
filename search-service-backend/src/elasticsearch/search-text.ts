// Index values together so future AND queries may match words in different fields.
export function buildSearchText(data: unknown): string {
  if (data === null || data === undefined) return '';
  if (Array.isArray(data)) return data.map((value: unknown) => buildSearchText(value)).join(' ');
  if (typeof data === 'object') return Object.values(data).map(buildSearchText).join(' ');
  if (typeof data === 'string' || typeof data === 'number' || typeof data === 'boolean') return String(data);
  return '';
}
