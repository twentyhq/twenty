import { isNonEmptyString } from '@sniptt/guards';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloConnectionProblem,
  AlloWebhookRegistrationService,
} from 'src/logic-functions/services/allo-webhook-registration.service';

const NOT_SENDING_CALLS_TITLE = 'Allo is not sending calls to Twenty';

const PROBLEMS: Record<
  AlloConnectionProblem,
  Exclude<CheckConnectionResult, { status: 'OK' }>
> = {
  NOT_SET_UP_YET: {
    status: 'INFO',
    title: 'Allo is still being set up',
    description:
      'Calls start arriving once setup finishes. If this message is still here after a minute, reconnect with the same API key.',
  },
  NOT_SENDING_CALLS: {
    status: 'ERROR',
    title: NOT_SENDING_CALLS_TITLE,
    description:
      'Twenty could not set up Allo to send it calls. Reconnect with the same API key to try again.',
  },
  WEBHOOK_DELETED: {
    status: 'ERROR',
    title: NOT_SENDING_CALLS_TITLE,
    description:
      'The link that sends calls to Twenty was deleted in Allo. Reconnect with the same API key to restore it.',
  },
  WEBHOOK_DISABLED: {
    status: 'ERROR',
    title: 'Allo stopped sending calls to Twenty',
    description:
      'Allo turned off the link to Twenty after failing to reach it for 5 days. Reconnect with the same API key to turn it back on.',
  },
  WEBHOOK_NOT_SUBSCRIBED: {
    status: 'ERROR',
    title: NOT_SENDING_CALLS_TITLE,
    description:
      'The link to Twenty in Allo no longer includes finished calls. Reconnect with the same API key to fix it.',
  },
  WEBHOOK_URL_CHANGED: {
    status: 'ERROR',
    title: NOT_SENDING_CALLS_TITLE,
    description:
      'The address of this Twenty server changed, so Allo still sends calls to the old one. Reconnect with the same API key to point Allo at the new address.',
  },
  API_KEY_REJECTED: {
    status: 'ERROR',
    title: 'This Allo API key no longer works',
    description:
      'Allo refused the key, so calls are not logged. Create a key with the WEBHOOKS_READ_WRITE scope in Allo under Settings, API, then reconnect with it.',
  },
};

const buildReconnectLocationOrNull = ({
  connectionProviderName,
  connectedAccountId,
}: Pick<
  CheckConnectionPayload,
  'connectionProviderName' | 'connectedAccountId'
>): string | null => {
  const applicationId = process.env.APPLICATION_ID;

  if (!isNonEmptyString(applicationId)) {
    return null;
  }

  return `/settings/applications/${encodeURIComponent(applicationId)}/connect/${encodeURIComponent(connectionProviderName)}?${new URLSearchParams(
    { reconnectingConnectedAccountId: connectedAccountId },
  ).toString()}`;
};

export const alloCheckConnectionHandler = async (
  payload: CheckConnectionPayload,
): Promise<CheckConnectionResult> => {
  const problem = await new AlloWebhookRegistrationService(
    payload.connectedAccountId,
  ).findProblemOrThrow();

  if (!isDefined(problem)) {
    return { status: 'OK' };
  }

  const reconnectLocation = buildReconnectLocationOrNull(payload);

  if (!isDefined(reconnectLocation)) {
    return PROBLEMS[problem];
  }

  return {
    ...PROBLEMS[problem],
    action: { label: 'Reconnect', location: reconnectLocation },
  };
};
