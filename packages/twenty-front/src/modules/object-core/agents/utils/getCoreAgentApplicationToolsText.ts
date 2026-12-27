import { plural, t } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';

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

  const mcpServersText = plural(mcpServers.length, {
    one: 'MCP server',
    other: '# MCP servers',
  });
  const mcpServersToolCount = mcpServers.reduce(
    (count, { tools }) => count + tools.length,
    0,
  );

  const toolTexts = [
    ...(logicFunctions.length > 0
      ? [
          otherLogicFunctionCount > 0
            ? t`${logicFunctionNames} and ${otherLogicFunctionCount} more`
            : logicFunctionNames,
        ]
      : []),
    ...(mcpServers.length > 0
      ? [
          plural(mcpServersToolCount, {
            one: `${mcpServersText}, # tool`,
            other: `${mcpServersText}, # tools`,
          }),
        ]
      : []),
  ];

  return isNonEmptyArray(toolTexts) ? toolTexts.join(' · ') : t`No tools`;
};
