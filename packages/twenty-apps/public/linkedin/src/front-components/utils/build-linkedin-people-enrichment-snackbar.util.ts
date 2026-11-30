import { t } from 'twenty-sdk/front-component';

import { type LinkedinEnrichPeopleRouteResponse } from 'src/types/linkedin-enrich-people-route-response.type';

export const buildLinkedinPeopleEnrichmentSnackbar = ({
  isEnrichmentAvailable,
  enrichedCount,
  results,
}: Pick<
  LinkedinEnrichPeopleRouteResponse,
  'isEnrichmentAvailable' | 'enrichedCount' | 'results'
>): {
  message: string;
  variant: 'success' | 'error';
} => {
  if (!isEnrichmentAvailable) {
    return {
      message: t(
        'Turn on enrichment in your LinkedIn settings to enrich people.',
      ),
      variant: 'error',
    };
  }

  const notEnrichedCount = results.filter(
    ({ status }) =>
      status === 'NOT_PROCESSED' ||
      status === 'LOOKUP_LIMIT_REACHED' ||
      status === 'FAILED',
  ).length;

  if (notEnrichedCount > 0) {
    return {
      message: t(
        '{enrichedCount} enriched, {notEnrichedCount} could not be enriched now. Try again later.',
        { enrichedCount, notEnrichedCount },
      ),
      variant: 'error',
    };
  }

  if (enrichedCount === 0) {
    return {
      message: results.every(({ status }) => status === 'NO_LINKEDIN_PROFILE')
        ? t('Add a LinkedIn link to enrich people.')
        : t('Nothing new to add from LinkedIn.'),
      variant: 'success',
    };
  }

  return {
    message:
      enrichedCount === 1
        ? t('1 person enriched from LinkedIn.')
        : t('{enrichedCount} people enriched from LinkedIn.', {
            enrichedCount,
          }),
    variant: 'success',
  };
};
