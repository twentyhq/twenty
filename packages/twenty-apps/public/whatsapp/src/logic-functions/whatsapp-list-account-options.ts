import { defineLogicFunction } from 'twenty-sdk/define';
import {
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';
import { WHATSAPP_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const whatsappListAccountOptionsHandler = async (
  _input: Record<string, unknown>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ value: string; label: string; isDefault?: true }[]> => {
  if (!isDefined(context.userWorkspaceId)) {
    return [];
  }

  const ownConnections = (
    await listConnections({ providerName: WHATSAPP_PROVIDER_NAME })
  )
    .filter(
      (connection) => connection.userWorkspaceId === context.userWorkspaceId,
    )
    .sort(
      (first, second) =>
        first.name.localeCompare(second.name) ||
        first.id.localeCompare(second.id),
    );

  return ownConnections.map((connection) => ({
    value: connection.id,
    label: connection.name,
    ...(ownConnections.length === 1 ? { isDefault: true as const } : {}),
  }));
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-list-account-options',
  description:
    'Lists the requesting member’s WhatsApp accounts for workflow input options.',
  timeoutSeconds: 10,
  handler: whatsappListAccountOptionsHandler,
});
