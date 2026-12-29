import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { AIRCALL_LINK_PAST_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  AircallPastCallLinkingService,
  type AircallPastCallLinkOutcome,
} from 'src/logic-functions/services/aircall-past-call-linking.service';
import { type AircallPastCallLinkJob } from 'src/logic-functions/types/aircall-past-call-link-job.type';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const aircallLinkPastCallHandler = async (
  job: AircallPastCallLinkJob,
): Promise<{ outcome: AircallPastCallLinkOutcome }> => ({
  outcome: await new AircallPastCallLinkingService()
    .linkCallOrThrow(job)
    .catch((error: unknown) => {
      throw new RetryableLogicFunctionError(
        `[aircall] Could not link call participant ${job.callParticipantId} to person ${job.personId}: ${toErrorMessage(error)}`,
      );
    }),
});

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_LINK_PAST_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-link-past-call',
  description:
    'Links one earlier Aircall call to a person whose number was just saved, and names the call after them.',
  timeoutSeconds: 60,
  retryLimit: 3,
  handler: aircallLinkPastCallHandler,
});
