import { plural } from '@lingui/core/macro';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';

export const getCoreAgentToolCountText = ({
  logicFunctions,
  mcpServers,
}: Pick<CoreAgentApplication, 'logicFunctions' | 'mcpServers'>): string => {
  const toolCount =
    logicFunctions.length + mcpServers.flatMap(({ tools }) => tools).length;

  return plural(toolCount, {
    0: 'No tools',
    one: '# tool',
    other: '# tools',
  });
};
