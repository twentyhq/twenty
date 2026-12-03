import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';

// Read from the server so the Account field shows the same logo as the host's connection rows.
// The logo is cosmetic: any failure resolves to null instead of failing the settings view.
export const getLinkedinConnectionProviderLogoUrl = async (): Promise<
  string | null
> => {
  const applicationId = process.env.APPLICATION_ID;

  if (!isNonEmptyString(applicationId)) {
    return null;
  }

  try {
    const { applicationConnectionProviders } =
      await new MetadataApiClient().query({
        applicationConnectionProviders: {
          __args: { applicationId },
          name: true,
          logoUrl: true,
        },
      });

    return (
      applicationConnectionProviders.find(
        ({ name }) => name === LINKEDIN_PROVIDER_NAME,
      )?.logoUrl ?? null
    );
  } catch {
    return null;
  }
};
