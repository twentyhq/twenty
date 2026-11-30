import { type LinkedinPeopleEnrichmentSummary } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';

export type LinkedinEnrichPeopleRouteResponse =
  LinkedinPeopleEnrichmentSummary & { isEnrichmentAvailable: boolean };
