import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  findConnectionForRequest,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';

type LinkedinActionSender =
  | { connectedAccountId: string; unipileAccountId: string }
  | { error: string };

export const findLinkedinActionSender = async ({
  connectedAccountId,
  context,
}: {
  connectedAccountId: unknown;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
}): Promise<LinkedinActionSender> => {
  const connectionId = isString(connectedAccountId)
    ? connectedAccountId.trim()
    : '';

  if (!isNonEmptyString(connectionId)) {
    return { error: 'connectedAccountId is required.' };
  }

  const connections = await listConnections({
    providerName: LINKEDIN_PROVIDER_NAME,
  });
  const connection = findConnectionForRequest(
    connections.filter(({ id }) => id === connectionId),
    context,
  );

  if (!isDefined(connection)) {
    return {
      error:
        'This LinkedIn account is unavailable to the member running the workflow. Personal accounts require a run as their owner.',
    };
  }

  if (!isNonEmptyString(connection.externalAccountId)) {
    return {
      error: 'This LinkedIn account has no Unipile account. Reconnect it.',
    };
  }

  return {
    connectedAccountId: connection.id,
    unipileAccountId: connection.externalAccountId,
  };
};
