import { BadRequestException } from '@nestjs/common';

export const FREQUENCY_PATTERN = /^(?!0+:00$)[0-9]{2,}:[0-5][0-9]$(?![\s\S])/;
const MAX_DATE_MS = 8_640_000_000_000_000;

export function frequencyToMilliseconds(frequency: string): number {
  if (typeof frequency !== 'string' || !FREQUENCY_PATTERN.test(frequency)) {
    throw new BadRequestException('frequency debe ser un intervalo HH:mm mayor a cero, con al menos dos dígitos de horas y minutos entre 00 y 59.');
  }
  const [hours, minutes] = frequency.split(':').map(Number);
  const duration = (hours * 60 + minutes) * 60_000;
  if (!Number.isSafeInteger(duration) || duration <= 0 || duration > MAX_DATE_MS) {
    throw new BadRequestException('frequency excede el rango permitido para una duración.');
  }
  return duration;
}

export function calculateNextExecution(frequency: string, from: Date): Date {
  const next = from.getTime() + frequencyToMilliseconds(frequency);
  if (!Number.isSafeInteger(next) || Math.abs(next) > MAX_DATE_MS) {
    throw new BadRequestException('frequency no permite calcular una fecha de ejecución válida.');
  }
  return new Date(next);
}
