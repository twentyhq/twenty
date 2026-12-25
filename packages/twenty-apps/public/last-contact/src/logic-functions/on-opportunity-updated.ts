import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { OPPORTUNITY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { recomputeOpportunitiesLastContact } from 'src/utils/recompute-opportunity-last-contact';

type OpportunityUpdate = { id?: string | null };

const handler = async (
  batch: DatabaseEventBatchPayload<ObjectRecordUpdateEvent<OpportunityUpdate>>,
): Promise<void> => {
  console.log('on-opportunity-updated started', {
    eventCount: batch.events.length,
  });

  const opportunityIds = new Set<string>();

  for (const event of batch.events) {
    const opportunityId = event.properties.after?.id ?? event.recordId;

    if (opportunityId) {
      opportunityIds.add(opportunityId);
    }
  }

  if (opportunityIds.size === 0) {
    return;
  }

  await recomputeOpportunitiesLastContact(new CoreApiClient(), [
    ...opportunityIds,
  ]);
};

const OPPORTUNITY = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity;

export default defineLogicFunction({
  universalIdentifier: OPPORTUNITY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-opportunity-updated',
  description:
    "Recomputes an opportunity's last contact from its point of contact when the point of contact changes.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: OPPORTUNITY.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      OPPORTUNITY.fields.pointOfContact.universalIdentifier,
    ],
    batchMode: true,
  },
  handler,
});
