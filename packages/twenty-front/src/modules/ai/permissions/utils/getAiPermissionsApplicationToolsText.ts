import { plural, t } from '@lingui/core/macro';

import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';
import { getAiPermissionsToolCountText } from '@/ai/permissions/utils/getAiPermissionsToolCountText';

const NAMED_LOGIC_FUNCTION_COUNT = 2;

export const getAiPermissionsApplicationToolsText = ({
  logicFunctions,
  mcpServers,
}: Pick<AiPermissionsApplication, 'logicFunctions' | 'mcpServers'>): string => {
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
    getAiPermissionsToolCountText({ logicFunctions: [], mcpServers }),
  ].join(', ');

  return logicFunctions.length === 0
    ? mcpServersText
    : [logicFunctionsText, mcpServersText].join(' · ');
};
