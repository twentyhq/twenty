import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_ENRICH_PEOPLE_MAX_COUNT } from 'src/constants/linkedin-enrich-people-max-count.constant';
import { LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/linkedin-enrich-people-timeout-seconds.constant';
import { LINKEDIN_ENRICH_PEOPLE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinPeopleEnrichmentSummary } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { enrichLinkedinPeople } from 'src/logic-functions/utils/enrich-linkedin-people.util';
import { extractLinkedinEnrichPersonIds } from 'src/logic-functions/utils/extract-linkedin-enrich-person-ids.util';
import { getLinkedinEnrichPeopleDeadline } from 'src/logic-functions/utils/get-linkedin-enrich-people-deadline.util';

type LinkedinEnrichPeopleInput = {
  people?: Parameters<typeof extractLinkedinEnrichPersonIds>[0];
};

export const linkedinEnrichPeopleHandler = (
  input: LinkedinEnrichPeopleInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinPeopleEnrichmentSummary> =>
  enrichLinkedinPeople({
    personIds: extractLinkedinEnrichPersonIds(input?.people),
    userWorkspaceId: context.userWorkspaceId,
    deadlineAtMs: getLinkedinEnrichPeopleDeadline(),
  });

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_ENRICH_PEOPLE_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-enrich-people',
  description: `Fills the empty job title, email and phone of up to ${LINKEDIN_ENRICH_PEOPLE_MAX_COUNT} people from their LinkedIn profile. Values already set are never changed. A person needs a LinkedIn link to be enriched.`,
  timeoutSeconds: LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS,
  handler: linkedinEnrichPeopleHandler,
  workflowActionTriggerSettings: {
    label: 'Enrich people with LinkedIn',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          people: {
            type: 'records',
            objectUniversalIdentifier:
              STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
            label: 'People',
          },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          enrichedCount: { type: 'number', label: 'Enriched people' },
          results: {
            type: 'array',
            label: 'Results',
            items: {
              type: 'object',
              properties: {
                personId: { type: 'string', label: 'Person Id' },
                status: { type: 'string', label: 'Status' },
                updatedFields: {
                  type: 'array',
                  label: 'Updated fields',
                  items: { type: 'string' },
                },
              },
            },
          },
        },
      },
    ],
  },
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
