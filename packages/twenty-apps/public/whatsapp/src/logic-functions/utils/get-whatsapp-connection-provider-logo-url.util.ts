import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';

// The logo is cosmetic: a failed lookup must not fail the settings view
export const getWhatsappConnectionProviderLogoUrl = async (): Promise<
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
      ({ name }) => name === WHATSAPP_PROVIDER_NAME,
    )?.logoUrl;

    return isNonEmptyString(logoUrl) ? logoUrl : null;
  } catch {
    return null;
  }
};
