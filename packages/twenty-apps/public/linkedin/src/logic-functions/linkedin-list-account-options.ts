import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';

export const linkedinListAccountOptionsHandler = async (
  _input: Record<string, unknown>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ value: string; label: string }[]> => {
  const { connections } = await findOwnLinkedinConnections({ context });

  return connections
    .filter((connection) => connection.scope === 'USER')
    .map((connection) => ({
      value: connection.id,
      label: connection.name,
    }));
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-list-account-options',
  description:
    'Lists the requesting member’s personal LinkedIn accounts for workflow input options.',
  timeoutSeconds: 10,
  handler: linkedinListAccountOptionsHandler,
});
