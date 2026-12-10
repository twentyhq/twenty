import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_WEBHOOK_PATH } from 'src/constants/allo-webhook-path.constant';
import { AlloWebhookRegistrationError } from 'src/logic-functions/types/allo-webhook-registration-error';
import { getFunctionsBaseUrlOrNull } from 'src/logic-functions/utils/get-functions-base-url.util';

// Not RestApiClient.resolveUrl: it falls back to TWENTY_INTERNAL_API_URL, which Allo cannot reach
export const getAlloWebhookUrlOrThrow = (connectedAccountId: string): URL => {
  const functionsBaseUrl = getFunctionsBaseUrlOrNull();

  if (!isDefined(functionsBaseUrl)) {
    throw new AlloWebhookRegistrationError({
      message:
        'TWENTY_FUNCTIONS_URL or TWENTY_API_URL must hold a valid URL to register the Allo webhook',
    });
  }

  const webhookUrl = new URL(`${functionsBaseUrl}${ALLO_WEBHOOK_PATH}`);

  webhookUrl.searchParams.set(
    ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    connectedAccountId,
  );

  return webhookUrl;
};
