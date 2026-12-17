import { TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS } from '@/application/constants/TwentyPublicAppUniversalIdentifiers';

export const isTwentyPublicApplication = (universalIdentifier: string) =>
  Object.values(TWENTY_PUBLIC_APP_UNIVERSAL_IDENTIFIERS).some(
    (twentyPublicAppUniversalIdentifier) =>
      twentyPublicAppUniversalIdentifier === universalIdentifier,
  );
