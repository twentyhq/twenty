import { type LinkedinEnrichPeopleRouteResponse } from 'src/types/linkedin-enrich-people-route-response.type';

export const buildLinkedinPeopleEnrichmentSnackbar = ({
  isEnrichmentAvailable,
  enrichedCount,
  results,
}: LinkedinEnrichPeopleRouteResponse): {
  message: string;
  variant: 'success' | 'error';
} => {
  if (!isEnrichmentAvailable) {
    return {
      message: 'Turn on enrichment in your LinkedIn settings to enrich people.',
      variant: 'error',
    };
  }

  const notProcessedCount = results.filter(
    ({ status }) =>
      status === 'NOT_PROCESSED' ||
      status === 'LOOKUP_LIMIT_REACHED' ||
      status === 'FAILED',
  ).length;

  if (notProcessedCount > 0) {
    return {
      message: `${enrichedCount} enriched, ${notProcessedCount} could not be enriched now. Try again later.`,
      variant: 'error',
    };
  }

  if (enrichedCount === 0) {
    return {
      message: results.every(({ status }) => status === 'NO_LINKEDIN_PROFILE')
        ? 'Add a LinkedIn link to enrich people.'
        : 'Nothing new to add from LinkedIn.',
      variant: 'success',
    };
  }

  return {
    message:
      enrichedCount === 1
        ? '1 person enriched from LinkedIn.'
        : `${enrichedCount} people enriched from LinkedIn.`,
    variant: 'success',
  };
};
