import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_SCOPE } from 'src/constants/allo-webhook-scope.constant';
import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-url-or-throw.util';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const HTTPS_PROTOCOL = 'https:';
const PLACEHOLDER_CONNECTION_ID = '00000000-0000-4000-8000-000000000000';

const getWebhookUrlOrNull = ({
  functionsUrl,
  apiUrl,
}: {
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
}): URL | null => {
  try {
    return new URL(
      getAlloWebhookUrlOrThrow({
        functionsUrl,
        apiUrl,
        connectedAccountId: PLACEHOLDER_CONNECTION_ID,
      }),
    );
  } catch {
    return null;
  }
};

// Identify runs before the connection is saved; on-connect failures only surface later
const assertAlloCanReachTwentyOrThrow = ({
  functionsUrl,
  apiUrl,
}: {
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
}): void => {
  const webhookUrl = getWebhookUrlOrNull({ functionsUrl, apiUrl });

  if (!isDefined(webhookUrl)) {
    throw new Error(
      'This Twenty server does not know its public address, so Allo cannot send calls to it. Ask your Twenty administrator to set SERVER_URL.',
    );
  }

  if (webhookUrl.protocol !== HTTPS_PROTOCOL) {
    throw new Error(
      `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${webhookUrl.origin}. Serve Twenty over HTTPS, then connect Allo again.`,
    );
  }
};

export const alloIdentifyAccountHandler = async ({
  payload,
  functionsUrl,
  apiUrl,
  createAlloApiClient,
}: {
  payload: Pick<IdentifyAccountPayload, 'accessToken'>;
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
  createAlloApiClient: (apiKey: string) => Pick<AlloApiClient, 'getApiKeyInfo'>;
}): Promise<IdentifyAccountResult> => {
  if (!isNonEmptyString(payload.accessToken)) {
    throw new Error('Paste an Allo API key to connect Allo.');
  }

  assertAlloCanReachTwentyOrThrow({ functionsUrl, apiUrl });

  const apiKeyInfo = await createAlloApiClient(payload.accessToken)
    .getApiKeyInfo()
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
