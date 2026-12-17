import { isNonEmptyString } from 'twenty-shared/utils';

export const isPartnersApiConfigured = (): boolean => {
  const hasUrl = isNonEmptyString(process.env.TWENTY_PARTNERS_API_URL);
  const hasKey = isNonEmptyString(process.env.TWENTY_PARTNERS_API_KEY);
  const isConfigured = hasUrl && hasKey;

  if (
    !isConfigured &&
    (hasUrl || hasKey || process.env.NODE_ENV === 'production')
  ) {
    console.error(
      '[partners] TWENTY_PARTNERS_API_URL and TWENTY_PARTNERS_API_KEY must both be set; showing the snapshot',
    );
  }

  return isConfigured;
};
