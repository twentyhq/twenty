import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { fetchAlloSettingsOrThrow } from 'src/front-components/utils/fetch-allo-settings-or-throw.util';
import { type AlloSettings } from 'src/types/allo-settings.type';

export const updateAlloSettingsOrThrow = async ({
  contactCreationPolicy,
  isNameMatchingEnabled,
}: Partial<
  Pick<AlloSettings, 'contactCreationPolicy' | 'isNameMatchingEnabled'>
>): Promise<AlloSettings> => {
  const metadataApiClient = new MetadataApiClient();

  if (isDefined(contactCreationPolicy)) {
    await metadataApiClient.mutation({
      updateOneApplicationVariable: {
        __args: {
          key: ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
          value: contactCreationPolicy,
        },
      },
    });
  }

  if (isDefined(isNameMatchingEnabled)) {
    await metadataApiClient.mutation({
      updateOneApplicationVariable: {
        __args: {
          key: ALLO_APPLICATION_VARIABLE_KEYS.nameMatchingEnabled,
          value: String(isNameMatchingEnabled),
        },
      },
    });
  }

  return fetchAlloSettingsOrThrow();
};
