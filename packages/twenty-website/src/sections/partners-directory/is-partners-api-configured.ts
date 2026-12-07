import { isNonEmptyString } from 'twenty-shared/utils';

// Whether this deployment can reach the partners API: production has its URL
// and key; local runs and previews may have neither, and show the snapshot.
export const isPartnersApiConfigured = (): boolean => {
  const hasUrl = isNonEmptyString(process.env.TWENTY_PARTNERS_API_URL);
  const hasKey = isNonEmptyString(process.env.TWENTY_PARTNERS_API_KEY);

  if (hasUrl !== hasKey) {
    console.error(
      '[partners] TWENTY_PARTNERS_API_URL and TWENTY_PARTNERS_API_KEY must be set together; showing the snapshot',
    );
  }

  return hasUrl && hasKey;
};
