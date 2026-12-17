import { isNonEmptyString } from '@sniptt/guards';

export const parseSelectOptionLabelsFromText = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(isNonEmptyString);
