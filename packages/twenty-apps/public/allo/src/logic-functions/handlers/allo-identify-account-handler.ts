import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/allo-api-error.util';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/allo-webhook-url.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const ALLO_WEBHOOK_SCOPE = 'WEBHOOKS_READ_WRITE';
const PLACEHOLDER_CONNECTION_ID = '00000000-0000-4000-8000-000000000000';

const getWebhookUrlOrNull = (): URL | null => {
  try {
    return getAlloWebhookUrlOrThrow(PLACEHOLDER_CONNECTION_ID);
  } catch {
    return null;
  }
};

// Identify runs before the connection is saved; on-connect failures only surface later
const assertAlloCanReachTwentyOrThrow = (): void => {
  const webhookUrl = getWebhookUrlOrNull();

  if (!isDefined(webhookUrl)) {
    throw new Error(
      'This Twenty server does not know its public address, so Allo cannot send calls to it. Ask your Twenty administrator to set SERVER_URL.',
    );
  }

  if (webhookUrl.protocol !== 'https:') {
    throw new Error(
      `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${webhookUrl.origin}. Serve Twenty over HTTPS, then connect Allo again.`,
    );
  }
};

export const alloIdentifyAccountHandler = async ({
  accessToken,
}: IdentifyAccountPayload): Promise<IdentifyAccountResult> => {
  if (!isNonEmptyString(accessToken)) {
    throw new Error('Paste an Allo API key to connect Allo.');
  }

  assertAlloCanReachTwentyOrThrow();

  const apiKeyInfo = await new AlloApiService(accessToken)
    .getApiKeyInfoOrThrow()
    .catch((error: unknown) => {
      if (isAlloUnauthorizedError(error)) {
        throw new Error(
          'Allo rejected this API key. Check that you pasted the whole key and that it has not been revoked.',
        );
      }

      throw new Error(
        `Could not check the API key with Allo (${toErrorMessage(error)}). Try again in a moment.`,
      );
    });

  if (!apiKeyInfo.scopes.includes(ALLO_WEBHOOK_SCOPE)) {
    throw new Error(
      `This Allo API key lacks the ${ALLO_WEBHOOK_SCOPE} scope. Create a key with it in Allo under Settings, API, then paste the new key.`,
    );
  }

  const { team } = apiKeyInfo;

  if (!isDefined(team)) {
    return { externalAccountId: null };
  }

  return {
    externalAccountId: team.id,
    ...(isDefined(team.name) ? { handle: team.name, name: team.name } : {}),
  };
};
