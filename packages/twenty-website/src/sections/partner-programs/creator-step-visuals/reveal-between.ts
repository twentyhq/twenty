import { clampProgress } from '@/platform/motion';

export const revealBetween = (position: number, start: number, end: number) =>
  clampProgress((position - start) / (end - start));
