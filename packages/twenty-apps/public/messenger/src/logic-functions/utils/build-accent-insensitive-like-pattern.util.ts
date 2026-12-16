import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern.util';

// Record filters have no unaccent operator: letters that can carry an accent match any single character
const ACCENTABLE_LETTER_PATTERN = /[aceinosuyz]|[^\x00-\x7f]/i;

export const buildAccentInsensitiveLikePattern = (value: string): string =>
  [...value.normalize('NFC')]
    .map((character) =>
      ACCENTABLE_LETTER_PATTERN.test(character)
        ? '_'
        : escapeSqlLikePattern(character),
    )
    .join('');
