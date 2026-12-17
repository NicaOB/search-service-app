import { ValidateBy } from 'class-validator';
import { calculateNextExecution } from './frequency.js';

export function IsFrequency(): PropertyDecorator {
  return ValidateBy({
    name: 'isFrequency',
    validator: {
      validate(value: unknown) {
        if (typeof value !== 'string') return false;
        try { calculateNextExecution(value, new Date()); return true; }
        catch { return false; }
      },
      defaultMessage: () => 'frequency debe ser un intervalo HH:mm positivo y permitir calcular una fecha válida (ej.: 02:30 o 48:00).',
    },
  });
}
