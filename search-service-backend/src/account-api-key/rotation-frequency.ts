export type RotationFrequency = 'MANUAL' | 'MONTHLY' | 'YEARLY';

export function nextKeyRotation(frequency: RotationFrequency, from: Date): Date | null {
  if (frequency === 'MANUAL') return null;
  const next = new Date(from);
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + (frequency === 'MONTHLY' ? 1 : 12));
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
}
