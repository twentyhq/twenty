import { isNonEmptyString } from '@sniptt/guards';

import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';
import { SEARCH_OUTPUT_MAX_MATCH_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/search-output-max-match-length.constant';
import { isDefined } from 'twenty-shared/utils';

type SearchMatch = {
  charOffset: number;
  match: string;
  context: string;
};

type SearchOutputResult = {
  matches: SearchMatch[];
  totalMatches: number;
  hasMore: boolean;
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const compilePattern = (pattern: string): RegExp => {
  try {
    return new RegExp(pattern, 'g');
  } catch {
    return new RegExp(escapeRegExp(pattern), 'g');
  }
};

const truncateMatch = (match: string): string => {
  if (match.length <= SEARCH_OUTPUT_MAX_MATCH_LENGTH) {
    return match;
  }

  const half = Math.floor((SEARCH_OUTPUT_MAX_MATCH_LENGTH - 1) / 2);

  return `${match.slice(0, half)}…${match.slice(match.length - half)}`;
};

const buildContext = ({
  content,
  index,
  length,
  contextChars,
}: {
  content: string;
  index: number;
  length: number;
  contextChars: number;
}): string => {
  const start = Math.max(0, index - contextChars);
  const end = Math.min(content.length, index + length + contextChars);

  const prefix = start > 0 ? '…' : '';
  const suffix = end < content.length ? '…' : '';

  return `${prefix}${content.slice(start, end)}${suffix}`;
};

export const searchOutput = ({
  content,
  pattern,
  maxMatches,
  offset,
  contextChars,
}: {
  content: string;
  pattern: string;
  maxMatches: number;
  offset: number;
  contextChars: number;
}): SearchOutputResult => {
  if (!isNonEmptyString(pattern)) {
    throw new Error('Search pattern must be a non-empty string.');
  }

  const regex = compilePattern(pattern);
  const cappedMaxMatches = Math.min(maxMatches, MAX_SEARCH_OUTPUT_MATCHES);
  const cappedContextChars = Math.min(
    contextChars,
    MAX_SEARCH_OUTPUT_CONTEXT_CHARS,
  );

  const matches: SearchMatch[] = [];
  let totalMatches = 0;

  let execResult = regex.exec(content);

  while (isDefined(execResult)) {
    const index = execResult.index;
    const matched = execResult[0];

    if (totalMatches >= offset && matches.length < cappedMaxMatches) {
      matches.push({
        charOffset: index,
        match: truncateMatch(matched),
        context: buildContext({
          content,
          index,
          length: matched.length,
          contextChars: cappedContextChars,
        }),
      });
    }

    totalMatches += 1;

    if (matched.length === 0) {
      regex.lastIndex += 1;
    }

    execResult = regex.exec(content);
  }

  return {
    matches,
    totalMatches,
    hasMore: offset + matches.length < totalMatches,
  };
};
