import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
} from 'twenty-sdk/logic-function';

import { ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloWebhookState } from 'src/logic-functions/types/allo-webhook-state.type';

const RESULT_BY_ALLO_WEBHOOK_STATE: Record<
  AlloWebhookState,
  CheckConnectionResult
> = {
  DELIVERING: { status: 'OK' },
  DELIVERING_WITHOUT_ALL_TOPICS: {
    status: 'WARNING',
    title: 'Calls arrive from Allo without answer times or summary edits',
    description:
      'Twenty could not ask Allo to send answer times and summary edits. It tries again on the next check. If this message stays, reconnect with the same API key.',
  },
  SETUP_INCOMPLETE: {
    status: 'WARNING',
    title: 'Calls from Allo do not reach Twenty yet',
    description:
      'Setup usually finishes within a minute. If this message stays, reconnect with the same API key.',
  },
  KEY_REJECTED: {
    status: 'ERROR',
    title: 'Allo rejected the API key',
    description: 'Reconnect Allo with a new API key to keep receiving calls.',
  },
  NOT_DELIVERING: {
    status: 'ERROR',
    title: 'Allo stopped sending calls to Twenty',
    description:
      'The webhook that sends calls to Twenty was removed, turned off or changed in Allo. Reconnect with the same API key to restore it.',
  },
};

export const alloCheckConnectionHandler = async ({
  connectedAccountId,
}: Pick<
  CheckConnectionPayload,
  'connectedAccountId'
>): Promise<CheckConnectionResult> =>
  RESULT_BY_ALLO_WEBHOOK_STATE[
    await new AlloWebhookRegistrationService(
      connectedAccountId,
    ).findWebhookStateOrThrow()
  ];

export default defineLogicFunction({
  universalIdentifier:
    ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-check-connection',
  description:
    'Tells an admin when Allo is not sending calls to Twenty for an Allo connection.',
  timeoutSeconds: 10,
  handler: alloCheckConnectionHandler,
});
