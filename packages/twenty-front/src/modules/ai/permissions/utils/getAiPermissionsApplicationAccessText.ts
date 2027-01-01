import { t } from '@lingui/core/macro';

import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';
import { getAiPermissionsApplicationPermissionsText } from '@/ai/permissions/utils/getAiPermissionsApplicationPermissionsText';
import { getAiPermissionsToolCountText } from '@/ai/permissions/utils/getAiPermissionsToolCountText';

export const getAiPermissionsApplicationAccessText = (
  application: Omit<
    AiPermissionsApplication,
    'id' | 'universalIdentifier' | 'name'
  >,
): string => {
  const toolCountText = getAiPermissionsToolCountText(application);

  if (!application.access.canAccessApplication) {
    return toolCountText;
  }

  return [
    t`Can use`,
    getAiPermissionsApplicationPermissionsText(application) ?? toolCountText,
  ].join(' · ');
};
