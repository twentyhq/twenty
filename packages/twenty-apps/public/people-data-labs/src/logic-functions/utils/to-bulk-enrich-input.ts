import { type RoutePayload } from 'twenty-sdk/define';

import { isRoutePayload } from 'src/logic-functions/utils/is-route-payload';
import { type BulkEnrichInput } from 'src/types/bulk-enrich-input';

type EnrichRouteBody = { recordIds?: string[] };

export type EnrichInput = BulkEnrichInput | RoutePayload<EnrichRouteBody>;

export const toBulkEnrichInput = (input: EnrichInput): BulkEnrichInput =>
  isRoutePayload(input) ? { records: input.body?.recordIds ?? [] } : input;
