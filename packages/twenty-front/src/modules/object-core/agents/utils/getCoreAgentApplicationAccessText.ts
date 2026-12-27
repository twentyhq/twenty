import { plural, t } from '@lingui/core/macro';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getCoreAgentApplicationPermissionsText } from '@/object-core/agents/utils/getCoreAgentApplicationPermissionsText';

export const getCoreAgentApplicationAccessText = (
  application: Omit<
    CoreAgentApplication,
    'id' | 'universalIdentifier' | 'name'
  >,
): string => {
  const toolCount = application.mcpServers.reduce(
    (count, { tools }) => count + tools.length,
    application.logicFunctions.length,
  );
  const toolCountText = plural(toolCount, {
    0: 'No tools',
    one: '# tool',
    other: '# tools',
  });

  if (!application.access.canAccessApplication) {
    return toolCountText;
  }

  return [
    t`Can use`,
    getCoreAgentApplicationPermissionsText(application) ?? toolCountText,
  ].join(' · ');
};
