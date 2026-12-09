import { isNonEmptyString, isNumber, isString } from '@sniptt/guards';

import { LINKEDIN_SEARCH_DEFAULT_RESULTS } from 'src/constants/linkedin-search-default-results.constant';
import { LINKEDIN_SEARCH_MAX_RESULTS } from 'src/constants/linkedin-search-max-results.constant';

export const getLinkedinSearchMaxResults = (maxResults: unknown): number => {
  const requested = isNumber(maxResults)
    ? maxResults
    : isString(maxResults) && isNonEmptyString(maxResults.trim())
      ? Number(maxResults)
      : LINKEDIN_SEARCH_DEFAULT_RESULTS;

  if (!Number.isInteger(requested) || requested < 1) {
    throw new Error('maxResults must be a positive whole number.');
  }

  return Math.min(requested, LINKEDIN_SEARCH_MAX_RESULTS);
};
