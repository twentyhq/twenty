import { isNonEmptyString } from '@sniptt/guards';

export const parsePastedSelectOptionLabels = (pastedText: string): string[] =>
  pastedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(isNonEmptyString);
