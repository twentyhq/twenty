import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import {
  type IdentifyAccountPayload,
  type IdentifyAccountResult,
  listConnections,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloConnectionRefusedError } from 'src/logic-functions/types/allo-connection-refused-error';
import { getAlloWebhookRouteUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-route-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const ALLO_REQUIRED_SCOPES = [
  'WEBHOOKS_READ_WRITE',
  'CONVERSATIONS_READ',
  'CRM_READ',
  'CRM_WRITE',
];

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

const assertAlloCanReachTwentyOrThrow = (): void => {
  const { protocol, origin } = getWebhookRouteUrlOrThrow();

  if (protocol !== 'https:') {
    throw new AlloConnectionRefusedError({
      message: `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${origin}. Serve Twenty over HTTPS, then connect Allo again.`,
    });
  }
};

// People and companies hold one Allo id each, which only one Allo team can fill
const assertNoOtherAlloTeamConnectedOrThrow = async (
  teamId: string | null,
): Promise<void> => {
  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  }).catch((error: unknown) => {
    throw new AlloConnectionRefusedError({
      message: `Could not check the Allo connections of this workspace (${toErrorMessage(error)}). Try again in a moment.`,
    });
  });
  const otherTeamConnection = connections.find(
    ({ externalAccountId }) => externalAccountId !== teamId,
  );

  if (isDefined(otherTeamConnection)) {
    throw new AlloConnectionRefusedError({
      message: `This workspace is already connected to another Allo team (${otherTeamConnection.name}). Remove that connection first, or paste a key of the same team.`,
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

  const missingScopes = ALLO_REQUIRED_SCOPES.filter(
    (scope) => !apiKeyInfo.scopes.includes(scope),
  );

  if (isNonEmptyArray(missingScopes)) {
    throw new AlloConnectionRefusedError({
      message: `This Allo API key lacks the ${missingScopes.join(' and ')} scope. Create a key with ${ALLO_REQUIRED_SCOPES.join(', ')} in Allo under Settings, API, then paste the new key.`,
    });
  }

  const { team } = apiKeyInfo;

  await assertNoOtherAlloTeamConnectedOrThrow(team?.id ?? null);

  if (!isDefined(team)) {
    return { externalAccountId: null };
  }

  return {
    externalAccountId: team.id,
    ...(isDefined(team.name) ? { handle: team.name, name: team.name } : {}),
  };
};
