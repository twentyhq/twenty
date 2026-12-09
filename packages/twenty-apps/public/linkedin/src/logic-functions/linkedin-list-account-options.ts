import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';

type LinkedinAccountOptions = {
  options: { value: string; label: string; isDefault?: true }[];
  callToAction?: { label: string; target: string };
};

export const linkedinListAccountOptionsHandler = async (
  _input: Record<string, unknown>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinAccountOptions> => {
  const { connections } = await findOwnLinkedinConnections({ context });

  const personalConnections = connections.filter(
    (connection) => connection.scope === 'USER',
  );

  const applicationId = process.env.APPLICATION_ID;

  return {
    options: personalConnections.map((connection) => ({
      value: connection.id,
      label: connection.name,
      ...(personalConnections.length === 1 ? { isDefault: true as const } : {}),
    })),
    ...(isNonEmptyString(applicationId)
      ? {
          callToAction: {
            label: 'Add account',
            target: `/settings/app-preferences/${applicationId}`,
          },
        }
      : {}),
  };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-list-account-options',
  description:
    'Lists the requesting member’s personal LinkedIn accounts for workflow input options.',
  timeoutSeconds: 10,
  handler: linkedinListAccountOptionsHandler,
});
