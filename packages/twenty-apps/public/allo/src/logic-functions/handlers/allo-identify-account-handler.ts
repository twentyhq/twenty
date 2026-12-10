import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloConnectionRefusedError } from 'src/logic-functions/types/allo-connection-refused-error';
import { getAlloWebhookRouteUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-route-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const ALLO_WEBHOOK_SCOPE = 'WEBHOOKS_READ_WRITE';

// Twenty gives an app no server route address until the app has a registration
const getWebhookRouteUrlOrThrow = (): URL => {
  try {
    return getAlloWebhookRouteUrlOrThrow();
  } catch {
    throw new AlloConnectionRefusedError({
      message:
        'This Twenty server gives the Allo app no webhook address, so Allo cannot send calls to it. Ask your Twenty administrator to claim the Allo app and install it on its owner workspace.',
    });
  }
};

// Identify runs before the connection is saved; on-connect failures only surface later
const assertAlloCanReachTwentyOrThrow = (): void => {
  const { protocol, origin } = getWebhookRouteUrlOrThrow();

  if (protocol !== 'https:') {
    throw new AlloConnectionRefusedError({
      message: `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${origin}. Serve Twenty over HTTPS, then connect Allo again.`,
    });
  }
};

export const alloIdentifyAccountHandler = async ({
  accessToken,
}: IdentifyAccountPayload): Promise<IdentifyAccountResult> => {
  if (!isNonEmptyString(accessToken)) {
    throw new AlloConnectionRefusedError({
      message: 'Paste an Allo API key to connect Allo.',
    });
  }

  assertAlloCanReachTwentyOrThrow();

  const apiKeyInfo = await new AlloApiService(accessToken)
    .getApiKeyInfoOrThrow()
    .catch((error: unknown) => {
      if (isAlloKeyRejectedError(error)) {
        throw new AlloConnectionRefusedError({
          message:
            'Allo rejected this API key. Check that you pasted the whole key and that it has not been revoked.',
        });
      }

      throw new AlloConnectionRefusedError({
        message: `Could not check the API key with Allo (${toErrorMessage(error)}). Try again in a moment.`,
      });
    });

  if (!apiKeyInfo.scopes.includes(ALLO_WEBHOOK_SCOPE)) {
    throw new AlloConnectionRefusedError({
      message: `This Allo API key lacks the ${ALLO_WEBHOOK_SCOPE} scope. Create a key with it in Allo under Settings, API, then paste the new key.`,
    });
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
