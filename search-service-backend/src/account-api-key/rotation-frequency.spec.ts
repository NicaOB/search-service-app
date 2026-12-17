import { nextKeyRotation } from './rotation-frequency.js';

describe('Calendario de rotación de API Keys', () => {
  it.each([
    ['MONTHLY', '2026-01-31T15:30:12.345Z', '2026-02-28T15:30:12.345Z'],
    ['MONTHLY', '2024-01-31T15:00:00Z', '2024-02-29T15:00:00Z'],
    ['MONTHLY', '2026-12-31T15:00:00Z', '2027-01-31T15:00:00Z'],
    ['YEARLY', '2024-02-29T15:00:00Z', '2025-02-28T15:00:00Z'],
    ['YEARLY', '2026-07-05T15:00:00Z', '2027-07-05T15:00:00Z'],
  ] as const)('%s desde %s calcula %s y no modifica la fecha original', (frequency, source, expected) => {
    const from = new Date(source);
    expect(nextKeyRotation(frequency, from)).toEqual(new Date(expected));
    expect(from).toEqual(new Date(source));
  });

  it('manual no programa una próxima rotación', () => {
    expect(nextKeyRotation('MANUAL', new Date())).toBeNull();
  });
});
