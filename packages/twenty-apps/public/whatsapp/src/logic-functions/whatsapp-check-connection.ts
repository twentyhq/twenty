import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
  getConnection,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type UnipileAccountStatus } from 'src/unipile/types/unipile-account-status.type';
import { getUnipileAccount } from 'src/unipile/utils/get-unipile-account.util';

const SIGNED_OUT = {
  title: 'This connection was unlinked from your phone',
  description: 'Reconnect your account to keep syncing.',
};

const INTERRUPTED = {
  title: 'WhatsApp sync is interrupted',
  description:
    'New messages may be delayed until WhatsApp can be reached again.',
};

// The webhook that reports a status change is not delivered again when it is missed
const RESULT_BY_UNIPILE_ACCOUNT_STATUS: Record<
  UnipileAccountStatus,
  CheckConnectionResult
> = {
  running: { status: 'OK' },
  disconnected: { status: 'ERROR', ...SIGNED_OUT },
  partial: { status: 'WARNING', ...SIGNED_OUT },
  errored: { status: 'ERROR', ...INTERRUPTED },
  degraded: { status: 'WARNING', ...INTERRUPTED },
};

export const whatsappCheckConnectionHandler = async ({
  connectedAccountId,
}: CheckConnectionPayload): Promise<CheckConnectionResult> => {
  const { externalAccountId } = await getConnection(connectedAccountId);

  if (!isNonEmptyString(externalAccountId)) {
    throw new Error(
      `WhatsApp connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const { status } = await getUnipileAccount(externalAccountId);

  return RESULT_BY_UNIPILE_ACCOUNT_STATUS[status];
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-check-connection',
  description:
    'Tells a member when Unipile reports their WhatsApp account signed out or interrupted.',
  timeoutSeconds: 10,
  handler: whatsappCheckConnectionHandler,
});
