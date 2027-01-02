import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY } from 'src/constants/aircall-contact-creation-policy.constant';
import { AIRCALL_NAME_MATCHING_ENABLED_VARIABLE_KEY } from 'src/constants/aircall-name-matching.constant';
import { fetchAircallSettingsOrThrow } from 'src/front-components/utils/fetch-aircall-settings-or-throw.util';
import { type AircallSettings } from 'src/types/aircall-settings.type';

const saveApplicationVariableOrThrow = async ({
  key,
  value,
}: {
  key: string;
  value: string;
}): Promise<void> => {
  await new MetadataApiClient().mutation({
    updateOneApplicationVariable: { __args: { key, value } },
  });
};

export const updateAircallSettingsOrThrow = async ({
  contactCreationPolicy,
  isNameMatchingEnabled,
}: Partial<
  Pick<AircallSettings, 'contactCreationPolicy' | 'isNameMatchingEnabled'>
>): Promise<AircallSettings> => {
  if (isDefined(contactCreationPolicy)) {
    await saveApplicationVariableOrThrow({
      key: AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY,
      value: contactCreationPolicy,
    });
  }

  if (isDefined(isNameMatchingEnabled)) {
    await saveApplicationVariableOrThrow({
      key: AIRCALL_NAME_MATCHING_ENABLED_VARIABLE_KEY,
      value: String(isNameMatchingEnabled),
    });
  }

  return fetchAircallSettingsOrThrow();
};
