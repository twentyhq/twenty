import { isNumber } from '@sniptt/guards';

export const parseUsedFreeCallRecordingMinutes = (value: unknown): number =>
  isNumber(value) && Number.isFinite(value) && value > 0 ? value : 0;
