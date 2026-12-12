import { Script } from 'node:vm';

import { isNonEmptyString, isObject } from '@sniptt/guards';

import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';
import { SEARCH_OUTPUT_MAX_MATCH_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/search-output-max-match-length.constant';
import { SEARCH_OUTPUT_TIMEOUT_MS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/search-output-timeout-ms.constant';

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

type SearchOutputOutcome =
  | { status: 'completed'; result: SearchOutputResult }
  | { status: 'timedOut' };

type RawMatch = {
  index: number;
  matched: string;
};

const MATCHING_SCRIPT = new Script(`
  const regex = new RegExp(source, 'g');
  const rawMatches = [];
  let totalMatches = 0;
  let execResult = regex.exec(content);

  while (execResult !== null) {
    if (totalMatches >= offset && rawMatches.length < limit) {
      rawMatches.push({ index: execResult.index, matched: execResult[0] });
    }

    totalMatches += 1;

    if (execResult[0].length === 0) {
      regex.lastIndex += 1;
    }

    execResult = regex.exec(content);
  }

  ({ rawMatches, totalMatches });
`);

const isScriptTimeoutError = (error: unknown): boolean =>
  isObject(error) &&
  'code' in error &&
  error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toRegExpSource = (pattern: string): string => {
  try {
    new RegExp(pattern, 'g');

    return pattern;
  } catch {
    return escapeRegExp(pattern);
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
}): SearchOutputOutcome => {
  if (!isNonEmptyString(pattern)) {
    throw new Error('Search pattern must be a non-empty string.');
  }

  const cappedMaxMatches = Math.min(maxMatches, MAX_SEARCH_OUTPUT_MATCHES);
  const cappedContextChars = Math.min(
    contextChars,
    MAX_SEARCH_OUTPUT_CONTEXT_CHARS,
  );

  let scriptOutput: { rawMatches: RawMatch[]; totalMatches: number };

  try {
    scriptOutput = MATCHING_SCRIPT.runInNewContext(
      {
        source: toRegExpSource(pattern),
        content,
        offset,
        limit: cappedMaxMatches,
      },
      { timeout: SEARCH_OUTPUT_TIMEOUT_MS },
    );
  } catch (error) {
    if (isScriptTimeoutError(error)) {
      return { status: 'timedOut' };
    }

    throw error;
  }

  const { totalMatches } = scriptOutput;

  const matches: SearchMatch[] = Array.from(
    scriptOutput.rawMatches,
    ({ index, matched }) => ({
      charOffset: index,
      match: truncateMatch(matched),
      context: buildContext({
        content,
        index,
        length: matched.length,
        contextChars: cappedContextChars,
      }),
    }),
  );

  return {
    status: 'completed',
    result: {
      matches,
      totalMatches,
      hasMore: offset + matches.length < totalMatches,
    },
  };
};
