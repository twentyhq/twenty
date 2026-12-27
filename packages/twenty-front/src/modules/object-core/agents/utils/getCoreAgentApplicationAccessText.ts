import { t } from '@lingui/core/macro';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getCoreAgentApplicationPermissionsText } from '@/object-core/agents/utils/getCoreAgentApplicationPermissionsText';
import { getCoreAgentToolCountText } from '@/object-core/agents/utils/getCoreAgentToolCountText';

export const getCoreAgentApplicationAccessText = (
  application: Omit<
    CoreAgentApplication,
    'id' | 'universalIdentifier' | 'name'
  >,
): string => {
  const toolCountText = getCoreAgentToolCountText(application);

  if (!application.access.canAccessApplication) {
    return toolCountText;
  }

  return [
    t`Can use`,
    getCoreAgentApplicationPermissionsText(application) ?? toolCountText,
  ].join(' · ');
};
