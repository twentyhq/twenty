import { isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_SCOPE } from 'src/constants/allo-webhook-scope.constant';
import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const alloIdentifyAccountHandler = async ({
  payload,
  createAlloApiClient,
}: {
  payload: Pick<IdentifyAccountPayload, 'accessToken'>;
  createAlloApiClient: (apiKey: string) => Pick<AlloApiClient, 'getApiKeyInfo'>;
}): Promise<IdentifyAccountResult> => {
  if (!isNonEmptyString(payload.accessToken)) {
    throw new Error('Paste an Allo API key to connect Allo.');
  }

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
