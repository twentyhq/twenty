import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
  ALLO_WEBHOOK_PATH,
} from 'src/constants/allo-webhook-route.constant';

const trimTrailingSlashes = (url: string): string => url.replace(/\/+$/, '');

const getFunctionsBaseUrlOrNull = (): string | null => {
  const functionsUrl = process.env.TWENTY_FUNCTIONS_URL?.trim();

  if (isNonEmptyString(functionsUrl)) {
    return trimTrailingSlashes(functionsUrl);
  }

  const apiUrl = process.env.TWENTY_API_URL?.trim();

  return isNonEmptyString(apiUrl) ? `${trimTrailingSlashes(apiUrl)}/s` : null;
};

// Not RestApiClient.resolveUrl: it falls back to TWENTY_INTERNAL_API_URL, which Allo cannot reach
export const getAlloWebhookUrlOrThrow = (connectedAccountId: string): URL => {
  const functionsBaseUrl = getFunctionsBaseUrlOrNull();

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

  return webhookUrl;
};

export const getAlloWebhookConnectionId = (
  webhookUrl: string,
): string | null => {
  try {
    return new URL(webhookUrl).searchParams.get(
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    );
  } catch {
    return null;
  }
};
