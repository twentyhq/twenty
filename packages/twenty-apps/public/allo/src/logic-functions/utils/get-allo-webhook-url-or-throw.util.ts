import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_WEBHOOK_PATH } from 'src/constants/allo-webhook-path.constant';

const trimTrailingSlashes = (url: string): string => url.replace(/\/+$/, '');

const getFunctionsBaseUrlOrNull = ({
  functionsUrl,
  apiUrl,
}: {
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
}): string | null => {
  const trimmedFunctionsUrl = functionsUrl?.trim();

  if (isNonEmptyString(trimmedFunctionsUrl)) {
    return trimTrailingSlashes(trimmedFunctionsUrl);
  }

  const trimmedApiUrl = apiUrl?.trim();

  if (isNonEmptyString(trimmedApiUrl)) {
    return `${trimTrailingSlashes(trimmedApiUrl)}/s`;
  }

  return null;
};

// Not RestApiClient.resolveUrl: it falls back to TWENTY_INTERNAL_API_URL, which Allo cannot reach
export const getAlloWebhookUrlOrThrow = ({
  functionsUrl,
  apiUrl,
  connectedAccountId,
}: {
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
  connectedAccountId: string;
}): string => {
  const functionsBaseUrl = getFunctionsBaseUrlOrNull({ functionsUrl, apiUrl });

  if (!isDefined(functionsBaseUrl)) {
    throw new Error(
      'TWENTY_FUNCTIONS_URL or TWENTY_API_URL is required to register the Allo webhook',
    );
  }

  const webhookUrl = new URL(`${functionsBaseUrl}${ALLO_WEBHOOK_PATH}`);

  webhookUrl.searchParams.set(
    ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    connectedAccountId,
  );

  return webhookUrl.toString();
};
