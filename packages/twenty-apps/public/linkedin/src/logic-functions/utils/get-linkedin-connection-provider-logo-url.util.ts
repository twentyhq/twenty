import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';

// The logo is cosmetic: a failed lookup must not fail the settings view
export const getLinkedinConnectionProviderLogoUrl = async (): Promise<
  string | null
> => {
  try {
    const { applicationConnectionProviders } =
      await new MetadataApiClient().query({
        applicationConnectionProviders: {
          __args: { applicationId: process.env.APPLICATION_ID ?? '' },
          name: true,
          logoUrl: true,
        },
      });

    const logoUrl = applicationConnectionProviders.find(
      ({ name }) => name === LINKEDIN_PROVIDER_NAME,
    )?.logoUrl;

    return isNonEmptyString(logoUrl) ? logoUrl : null;
  } catch {
    return null;
  }
};
