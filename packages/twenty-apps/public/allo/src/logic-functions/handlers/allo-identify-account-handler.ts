import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloConnectionRefusedError } from 'src/logic-functions/types/allo-connection-refused-error';
import { getFunctionsBaseUrlOrNull } from 'src/logic-functions/utils/get-functions-base-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const ALLO_WEBHOOK_SCOPE = 'WEBHOOKS_READ_WRITE';

// Identify runs before the connection is saved; on-connect failures only surface later
const assertAlloCanReachTwentyOrThrow = (): void => {
  const functionsBaseUrl = getFunctionsBaseUrlOrNull();

  if (!isDefined(functionsBaseUrl)) {
    throw new AlloConnectionRefusedError({
      message:
        'This Twenty server has no valid public address, so Allo cannot send calls to it. Ask your Twenty administrator to set PUBLIC_DOMAIN_URL, or SERVER_URL on a server with a single workspace.',
    });
  }

  const { protocol, origin } = new URL(functionsBaseUrl);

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
