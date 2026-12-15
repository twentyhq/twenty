import { TEXT_SORT_LOCALE } from '@/constants/TextSortLocale';

const textSortCollator = new Intl.Collator(TEXT_SORT_LOCALE);

// Mirrors the server's ORDER BY on text columns (COLLATE "en-x-icu"): letters ignore case and accents first,
// then accents, then case (lowercase first). Postgres breaks remaining ties by code point, so this does too
export const compareTextValues = (valueA: string, valueB: string): number => {
  const collatorComparison = textSortCollator.compare(valueA, valueB);

  if (collatorComparison !== 0 || valueA === valueB) {
    return collatorComparison;
  }

  return valueA < valueB ? -1 : 1;
};
