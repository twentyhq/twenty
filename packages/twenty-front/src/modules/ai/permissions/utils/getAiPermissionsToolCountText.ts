import { plural } from '@lingui/core/macro';

import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';

export const getAiPermissionsToolCountText = ({
  logicFunctions,
  mcpServers,
}: Pick<AiPermissionsApplication, 'logicFunctions' | 'mcpServers'>): string => {
  const toolCount =
    logicFunctions.length + mcpServers.flatMap(({ tools }) => tools).length;

  return plural(toolCount, {
    0: 'No tools',
    one: '# tool',
    other: '# tools',
  });
};
