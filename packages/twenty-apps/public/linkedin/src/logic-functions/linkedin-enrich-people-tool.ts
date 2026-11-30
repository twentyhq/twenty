import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ENRICH_PEOPLE_MAX_COUNT } from 'src/constants/linkedin-enrich-people-max-count.constant';
import { LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/linkedin-enrich-people-timeout-seconds.constant';
import { LINKEDIN_ENRICH_PEOPLE_TOOL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinEnrichPeopleInput } from 'src/logic-functions/types/linkedin-enrich-people-input.type';
import { type LinkedinPeopleEnrichmentSummary } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { enrichLinkedinPeopleOrThrow } from 'src/logic-functions/utils/enrich-linkedin-people-or-throw.util';
import { extractLinkedinEnrichPersonIds } from 'src/logic-functions/utils/extract-linkedin-enrich-person-ids.util';
import { getLinkedinEnrichPeopleDeadline } from 'src/logic-functions/utils/get-linkedin-enrich-people-deadline.util';
import { LinkedinEnrichmentUnavailableError } from 'src/logic-functions/utils/linkedin-enrichment-unavailable-error.util';

export const linkedinEnrichPeopleToolHandler = async (
  input: LinkedinEnrichPeopleInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinPeopleEnrichmentSummary> => {
  // Without a member every workspace account would qualify, as for workflows
  if (!isDefined(context.userWorkspaceId)) {
    throw new LinkedinEnrichmentUnavailableError();
  }

  return enrichLinkedinPeopleOrThrow({
    personIds: extractLinkedinEnrichPersonIds(input.people),
    accountScope: { kind: 'MEMBER', userWorkspaceId: context.userWorkspaceId },
    deadlineAtMs: getLinkedinEnrichPeopleDeadline(),
  });
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENRICH_PEOPLE_TOOL_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-people-tool',
  description: `Fills the empty job title, email and phone of up to ${LINKEDIN_ENRICH_PEOPLE_MAX_COUNT} people from their LinkedIn profile, using the requesting member LinkedIn accounts. Values already set are never changed. A person needs a LinkedIn link to be enriched.`,
  timeoutSeconds: LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS,
  handler: linkedinEnrichPeopleToolHandler,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        people: {
          type: 'array',
          items: { type: 'string' },
          description: `Ids of the Person records to enrich, at most ${LINKEDIN_ENRICH_PEOPLE_MAX_COUNT}.`,
        },
      },
      required: ['people'],
      additionalProperties: false,
    },
  },
});
