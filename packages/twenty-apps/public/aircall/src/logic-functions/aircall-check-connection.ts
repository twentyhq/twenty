import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
} from 'twenty-sdk/logic-function';

import { AIRCALL_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallWebhookState } from 'src/logic-functions/types/aircall-webhook-state.type';

const RESULT_BY_AIRCALL_WEBHOOK_STATE: Record<
  AircallWebhookState,
  CheckConnectionResult
> = {
  DELIVERING: { status: 'OK' },
  SETUP_INCOMPLETE: {
    status: 'WARNING',
    title: 'Calls from Aircall do not reach Twenty yet',
    description:
      'Setup usually finishes within a minute. If this message stays, reconnect with the same API key.',
  },
  KEY_REJECTED: {
    status: 'ERROR',
    title: 'Aircall rejected the API key',
    description:
      'Reconnect Aircall with a new API key to keep receiving calls.',
  },
  NOT_DELIVERING: {
    status: 'ERROR',
    title: 'Aircall stopped sending calls to Twenty',
    description:
      'The webhook that sends calls to Twenty was removed, turned off or changed in Aircall. Reconnect with the same API key to restore it.',
  },
};

export const aircallCheckConnectionHandler = async ({
  connectedAccountId,
}: Pick<
  CheckConnectionPayload,
  'connectedAccountId'
>): Promise<CheckConnectionResult> =>
  RESULT_BY_AIRCALL_WEBHOOK_STATE[
    await new AircallWebhookRegistrationService(
      connectedAccountId,
    ).findWebhookStateOrThrow()
  ];

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-check-connection',
  description:
    'Tells an admin when Aircall is not sending calls to Twenty for an Aircall connection.',
  timeoutSeconds: 10,
  handler: aircallCheckConnectionHandler,
});
