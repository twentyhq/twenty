import { isNonEmptyString, isNumber, isString } from '@sniptt/guards';

import { LINKEDIN_SEARCH_DEFAULT_RESULTS } from 'src/constants/linkedin-search-default-results.constant';
import { LINKEDIN_SEARCH_MAX_RESULTS } from 'src/constants/linkedin-search-max-results.constant';

const getRequestedResults = (maxResults: unknown): number => {
  if (isNumber(maxResults)) {
    return maxResults;
  }

  if (isString(maxResults) && isNonEmptyString(maxResults.trim())) {
    return Number(maxResults);
  }

  return LINKEDIN_SEARCH_DEFAULT_RESULTS;
};

export const getLinkedinSearchMaxResultsOrThrow = (
  maxResults: unknown,
): number => {
  const requested = getRequestedResults(maxResults);

  if (!Number.isInteger(requested) || requested < 1) {
    throw new Error('maxResults must be a positive whole number.');
  }

  return Math.min(requested, LINKEDIN_SEARCH_MAX_RESULTS);
};
