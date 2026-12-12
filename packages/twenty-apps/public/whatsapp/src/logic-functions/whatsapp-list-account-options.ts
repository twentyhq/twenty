import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { WHATSAPP_LIST_ACCOUNT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findOwnWhatsappConnections } from 'src/logic-functions/utils/find-own-whatsapp-connections.util';

export const whatsappListAccountOptionsHandler = async (
  _input: Record<string, unknown>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ value: string; label: string; isDefault?: true }[]> => {
  const ownConnections = await findOwnWhatsappConnections(context);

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
