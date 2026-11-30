import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ENRICHMENT_UNAVAILABLE_RESPONSE } from 'src/constants/linkedin-enrichment-unavailable-response.constant';
import { LINKEDIN_ENRICH_PEOPLE_ROUTE_PATH } from 'src/constants/linkedin-enrich-people-route-path.constant';
import { LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/linkedin-enrich-people-timeout-seconds.constant';
import { LINKEDIN_ENRICH_PEOPLE_ROUTE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinEnrichPeopleRouteResponse } from 'src/types/linkedin-enrich-people-route-response.type';
import { enrichLinkedinPeopleOrThrow } from 'src/logic-functions/utils/enrich-linkedin-people-or-throw.util';
import { extractLinkedinEnrichPersonIds } from 'src/logic-functions/utils/extract-linkedin-enrich-person-ids.util';
import { getLinkedinEnrichPeopleDeadline } from 'src/logic-functions/utils/get-linkedin-enrich-people-deadline.util';
import { LinkedinEnrichmentUnavailableError } from 'src/logic-functions/utils/linkedin-enrichment-unavailable-error.util';

export const linkedinEnrichPeopleRouteHandler = async (
  routePayload: Pick<RoutePayload<{ personIds?: string[] }>, 'body'>,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinEnrichPeopleRouteResponse> => {
  // Without a member every workspace account would qualify, as for workflows
  if (!isDefined(context.userWorkspaceId)) {
    return LINKEDIN_ENRICHMENT_UNAVAILABLE_RESPONSE;
  }

  try {
    return {
      isEnrichmentAvailable: true,
      ...(await enrichLinkedinPeopleOrThrow({
        personIds: extractLinkedinEnrichPersonIds(
          routePayload.body?.personIds ?? [],
        ),
        accountScope: {
          kind: 'MEMBER',
          userWorkspaceId: context.userWorkspaceId,
        },
        deadlineAtMs: getLinkedinEnrichPeopleDeadline(),
      })),
    };
  } catch (error) {
    if (error instanceof LinkedinEnrichmentUnavailableError) {
      return LINKEDIN_ENRICHMENT_UNAVAILABLE_RESPONSE;
    }

    throw error;
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENRICH_PEOPLE_ROUTE_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-people-route',
  description:
    'Fills the empty job title, email and phone of the selected people from their LinkedIn profile, using the requesting member LinkedIn accounts.',
  timeoutSeconds: LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS,
  handler: linkedinEnrichPeopleRouteHandler,
  httpRouteTriggerSettings: {
    path: LINKEDIN_ENRICH_PEOPLE_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
