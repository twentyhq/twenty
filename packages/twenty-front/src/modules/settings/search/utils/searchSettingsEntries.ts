import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';

type MatchStrength = 'none' | 'insideWord' | 'wordStart' | 'textStart';

const WORD_CHARACTER = /[\p{L}\p{N}]/u;

const LABEL_SCORE_BY_MATCH_STRENGTH: Record<MatchStrength, number> = {
  none: 0,
  insideWord: 60,
  wordStart: 100,
  textStart: 110,
};

const KEYWORD_SCORE_BY_MATCH_STRENGTH: Record<MatchStrength, number> = {
  none: 0,
  insideWord: 30,
  wordStart: 50,
  textStart: 55,
};

const BREADCRUMB_SCORE_BY_MATCH_STRENGTH: Record<MatchStrength, number> = {
  none: 0,
  insideWord: 0,
  wordStart: 16,
  textStart: 18,
};

const EXACT_MATCH_BONUS = 60;
const LABEL_PREFIX_BONUS = 30;

const KIND_BONUS: Record<SettingsSearchEntry['kind'], number> = {
  page: 4,
  tab: 3,
  section: 2,
};

const getMatchStrength = (text: string, token: string): MatchStrength => {
  let index = text.indexOf(token);
  let strength: MatchStrength = 'none';

  while (index !== -1) {
    if (index === 0) {
      return 'textStart';
    }

    strength = WORD_CHARACTER.test([...text.slice(0, index)].at(-1) ?? '')
      ? 'insideWord'
      : 'wordStart';

    if (strength === 'wordStart') {
      return strength;
    }

    index = text.indexOf(token, index + 1);
  }

  return strength;
};

const getEntryScore = ({
  entry,
  tokens,
  normalizedSearch,
}: {
  entry: SettingsSearchEntry;
  tokens: string[];
  normalizedSearch: string;
}): number | undefined => {
  const label = normalizeSearchText(entry.label);
  const keywords = entry.keywords.map(normalizeSearchText);
  const breadcrumb = normalizeSearchText(entry.breadcrumb.join(' / '));

  let score = 0;
  let hasOwnMatch = false;

  for (const token of tokens) {
    const ownScore = Math.max(
      LABEL_SCORE_BY_MATCH_STRENGTH[getMatchStrength(label, token)],
      ...keywords.map(
        (keyword) =>
          KEYWORD_SCORE_BY_MATCH_STRENGTH[getMatchStrength(keyword, token)],
      ),
    );
    const breadcrumbScore =
      BREADCRUMB_SCORE_BY_MATCH_STRENGTH[getMatchStrength(breadcrumb, token)];

    if (ownScore === 0 && breadcrumbScore === 0) {
      return undefined;
    }

    hasOwnMatch = hasOwnMatch || ownScore > 0;
    score += Math.max(ownScore, breadcrumbScore);
  }

  if (!hasOwnMatch) {
    return undefined;
  }

  if (label === normalizedSearch || keywords.includes(normalizedSearch)) {
    score += EXACT_MATCH_BONUS;
  } else if (label.startsWith(normalizedSearch)) {
    score += LABEL_PREFIX_BONUS;
  }

  return score + KIND_BONUS[entry.kind];
};

export const searchSettingsEntries = ({
  entries,
  search,
}: {
  entries: SettingsSearchEntry[];
  search: string;
}): SettingsSearchEntry[] => {
  const normalizedSearch = normalizeSearchText(search)
    .trim()
    .replace(/\s+/g, ' ');

  if (!isNonEmptyString(normalizedSearch)) {
    return [];
  }

  const tokens = [...new Set(normalizedSearch.split(' '))];

  return entries
    .map((entry, index) => ({
      entry,
      index,
      score: getEntryScore({ entry, tokens, normalizedSearch }),
    }))
    .filter((result): result is typeof result & { score: number } =>
      isDefined(result.score),
    )
    .sort(
      (first, second) =>
        second.score - first.score || first.index - second.index,
    )
    .map(({ entry }) => entry);
};
