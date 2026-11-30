import { type LinkedinEnrichPeopleRouteResponse } from 'src/types/linkedin-enrich-people-route-response.type';

export const LINKEDIN_ENRICHMENT_UNAVAILABLE_RESPONSE: LinkedinEnrichPeopleRouteResponse =
  { isEnrichmentAvailable: false, enrichedCount: 0, results: [] };
