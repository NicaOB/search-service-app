'use client';

import { useEffect } from 'react';
import { subscribeThemePreference } from '@/lib/theme';

export function ThemeObserver() {
  useEffect(() => subscribeThemePreference(() => {}), []);
  return null;
}
