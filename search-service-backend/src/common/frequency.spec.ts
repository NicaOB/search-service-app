import { calculateNextExecution, frequencyToMilliseconds } from './frequency.js';

describe('Intervalos de ejecución', () => {
  it.each([
    ['00:05', 300_000], ['00:30', 1_800_000], ['01:00', 3_600_000],
    ['02:30', 9_000_000], ['24:00', 86_400_000], ['48:00', 172_800_000],
    ['100:30', 361_800_000],
  ])('convierte %s a %i milisegundos', (frequency, expected) => {
    expect(frequencyToMilliseconds(frequency)).toBe(expected);
  });

  it.each(['00:00', '000:00', '01:60', '-01:00', '1:00', '01:0', '01:00\n', '', ' 01:00 ', '0 * * * *', '99999999999999999999:00', '2400000001:00'])(
    'rechaza formato, duración cero o desbordamiento: %j', frequency => {
      expect(() => frequencyToMilliseconds(frequency)).toThrow(expect.objectContaining({ status: 400 }));
    },
  );

  it('calcula desde la fecha recibida, atravesando días sin usar medianoche', () => {
    const start = new Date('2026-11-22T23:15:00.000Z');
    expect(calculateNextExecution('02:30', start).toISOString()).toBe('2026-11-23T01:45:00.000Z');
    expect(start.toISOString()).toBe('2026-11-22T23:15:00.000Z');
  });

  it('rechaza la suma que excede el rango Date, aunque la duración sola sea válida', () => {
    expect(frequencyToMilliseconds('2400000000:00')).toBe(8_640_000_000_000_000);
    expect(() => calculateNextExecution('2400000000:00', new Date('2026-11-22T14:00:00Z')))
      .toThrow(expect.objectContaining({ status: 400 }));
    expect(() => calculateNextExecution('00:01', new Date(NaN))).toThrow();
  });
});
