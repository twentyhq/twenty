import { isDefined } from 'twenty-sdk/utils';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { fetchAlloSettingsOrThrow } from 'src/front-components/utils/fetch-allo-settings-or-throw.util';
import { saveAlloContactSyncOrThrow } from 'src/front-components/utils/save-allo-contact-sync-or-throw.util';
import { saveApplicationVariableOrThrow } from 'src/front-components/utils/save-application-variable-or-throw.util';
import { type AlloSettings } from 'src/types/allo-settings.type';

export const updateAlloSettingsOrThrow = async ({
  contactCreationPolicy,
  isNameMatchingEnabled,
  isContactSyncEnabled,
}: Partial<
  Pick<
    AlloSettings,
    'contactCreationPolicy' | 'isNameMatchingEnabled' | 'isContactSyncEnabled'
  >
>): Promise<AlloSettings> => {
  if (isDefined(contactCreationPolicy)) {
    await saveApplicationVariableOrThrow({
      key: ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
      value: contactCreationPolicy,
    });
  }

  if (isDefined(isNameMatchingEnabled)) {
    await saveApplicationVariableOrThrow({
      key: ALLO_APPLICATION_VARIABLE_KEYS.isNameMatchingEnabled,
      value: String(isNameMatchingEnabled),
    });
  }

  if (isDefined(isContactSyncEnabled)) {
    await saveAlloContactSyncOrThrow(isContactSyncEnabled);
  }

  return fetchAlloSettingsOrThrow();
};
