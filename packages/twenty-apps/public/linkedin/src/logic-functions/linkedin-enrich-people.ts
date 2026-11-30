import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { LINKEDIN_ENRICH_PEOPLE_MAX_COUNT } from 'src/constants/linkedin-enrich-people-max-count.constant';
import { LINKEDIN_ENRICH_PEOPLE_TIMEOUT_SECONDS } from 'src/constants/linkedin-enrich-people-timeout-seconds.constant';
import { LINKEDIN_ENRICH_PEOPLE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinEnrichPeopleInput } from 'src/logic-functions/types/linkedin-enrich-people-input.type';
import { type LinkedinPeopleEnrichmentSummary } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { enrichLinkedinPeopleOrThrow } from 'src/logic-functions/utils/enrich-linkedin-people-or-throw.util';
import { extractLinkedinEnrichPersonIds } from 'src/logic-functions/utils/extract-linkedin-enrich-person-ids.util';
import { getLinkedinEnrichPeopleDeadline } from 'src/logic-functions/utils/get-linkedin-enrich-people-deadline.util';

export const linkedinEnrichPeopleHandler = (
  input: LinkedinEnrichPeopleInput,
): Promise<LinkedinPeopleEnrichmentSummary> =>
  enrichLinkedinPeopleOrThrow({
    personIds: extractLinkedinEnrichPersonIds(input.people),
    // A workflow uses the workspace's accounts, whoever started the run
    accountScope: { kind: 'WORKSPACE' },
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
});
