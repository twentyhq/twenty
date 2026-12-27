import { plural, t } from '@lingui/core/macro';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getCoreAgentToolCountText } from '@/object-core/agents/utils/getCoreAgentToolCountText';

const NAMED_LOGIC_FUNCTION_COUNT = 2;

export const getCoreAgentApplicationToolsText = ({
  logicFunctions,
  mcpServers,
}: Pick<CoreAgentApplication, 'logicFunctions' | 'mcpServers'>): string => {
  const logicFunctionNames = logicFunctions
    .slice(0, NAMED_LOGIC_FUNCTION_COUNT)
    .map(({ label }) => label)
    .join(', ');
  const otherLogicFunctionCount =
    logicFunctions.length - NAMED_LOGIC_FUNCTION_COUNT;
  const logicFunctionsText =
    otherLogicFunctionCount > 0
      ? t`${logicFunctionNames} and ${otherLogicFunctionCount} more`
      : logicFunctionNames;

  if (mcpServers.length === 0) {
    return logicFunctions.length === 0 ? t`No tools` : logicFunctionsText;
  }

  const mcpServersText = [
    plural(mcpServers.length, { one: 'MCP server', other: '# MCP servers' }),
    getCoreAgentToolCountText({ logicFunctions: [], mcpServers }),
  ].join(', ');

  return logicFunctions.length === 0
    ? mcpServersText
    : [logicFunctionsText, mcpServersText].join(' · ');
};
