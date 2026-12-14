import { type RoutePayload } from 'twenty-sdk/define';

import { isRoutePayload } from 'src/logic-functions/utils/is-route-payload';
import { type EnrichIpInput } from 'src/types/enrich-ip-input';

export type EnrichIpHandlerInput = EnrichIpInput | RoutePayload<EnrichIpInput>;

export const toEnrichIpInput = (input: EnrichIpHandlerInput): EnrichIpInput =>
  isRoutePayload(input) ? (input.body ?? {}) : input;
