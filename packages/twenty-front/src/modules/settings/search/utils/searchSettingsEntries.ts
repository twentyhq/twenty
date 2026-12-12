import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type SettingsSearchEntry } from '@/settings/search/types/SettingsSearchEntry';

const WORD_CHARACTER = /[\p{L}\p{M}\p{N}]/u;

const MATCH_TIER = {
  EXACT: 0,
  LABEL_PREFIX: 1,
  LABEL_WORD_START: 2,
  WORD_START: 3,
  CONTAINS: 4,
} as const;

const isAtWordStart = ({ text, token }: { text: string; token: string }) => {
  let index = text.indexOf(token);

  while (index !== -1) {
    const previousCharacter = [...text.slice(0, index)].at(-1);

    if (
      !isDefined(previousCharacter) ||
      !WORD_CHARACTER.test(previousCharacter)
    ) {
      return true;
    }

    index = text.indexOf(token, index + 1);
  }

  return false;
};

const getMatchTier = ({
  entry,
  tokens,
  normalizedSearch,
}: {
  entry: Pick<
    SettingsSearchEntry,
    'label' | 'keywords' | 'breadcrumb' | 'objectLabels'
  >;
  tokens: string[];
  normalizedSearch: string;
}): number | undefined => {
  const label = normalizeSearchText(entry.label);
  const keywords = entry.keywords.map(normalizeSearchText);
  const objectLabels = (entry.objectLabels ?? []).map(normalizeSearchText);
  const breadcrumb = normalizeSearchText(
    [...entry.breadcrumb, ...objectLabels].join(' '),
  );
  const ownTexts = [label, ...keywords];

  const isEveryTokenFound = tokens.every(
    (token) =>
      ownTexts.some((text) => text.includes(token)) ||
      isAtWordStart({ text: breadcrumb, token }),
  );
  const isAnyTokenInOwnTexts = tokens.some((token) =>
    ownTexts.some((text) => text.includes(token)),
  );
  const isObjectNamed =
    !isNonEmptyArray(objectLabels) ||
    tokens.some((token) =>
      objectLabels.some((text) => isAtWordStart({ text, token })),
    );

  if (!isEveryTokenFound || !isAnyTokenInOwnTexts || !isObjectNamed) {
    return undefined;
  }

  if (label === normalizedSearch || keywords.includes(normalizedSearch)) {
    return MATCH_TIER.EXACT;
  }

  if (label.startsWith(normalizedSearch)) {
    return MATCH_TIER.LABEL_PREFIX;
  }

  if (tokens.every((token) => isAtWordStart({ text: label, token }))) {
    return MATCH_TIER.LABEL_WORD_START;
  }

  if (
    tokens.every((token) =>
      [...ownTexts, breadcrumb].some((text) => isAtWordStart({ text, token })),
    )
  ) {
    return MATCH_TIER.WORD_START;
  }

  return MATCH_TIER.CONTAINS;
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
      tier: getMatchTier({ entry, tokens, normalizedSearch }),
    }))
    .filter((result): result is typeof result & { tier: number } =>
      isDefined(result.tier),
    )
    .sort(
      (first, second) => first.tier - second.tier || first.index - second.index,
    )
    .map(({ entry }) => entry);
};
