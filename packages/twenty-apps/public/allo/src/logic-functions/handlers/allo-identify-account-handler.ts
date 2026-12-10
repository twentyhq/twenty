import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const ALLO_WEBHOOK_SCOPE = 'WEBHOOKS_READ_WRITE';

export const alloIdentifyAccountHandler = async ({
  accessToken,
}: IdentifyAccountPayload): Promise<IdentifyAccountResult> => {
  if (!isNonEmptyString(accessToken)) {
    throw new Error('Paste an Allo API key to connect Allo.');
  }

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
