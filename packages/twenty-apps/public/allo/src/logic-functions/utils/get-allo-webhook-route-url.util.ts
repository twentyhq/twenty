import { getServerRouteUrl } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export const getAlloWebhookRouteUrlOrThrow = (): URL =>
  new URL(
    getServerRouteUrl(
      ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    ),
  );
