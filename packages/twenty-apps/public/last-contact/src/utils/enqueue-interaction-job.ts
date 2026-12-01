import { enqueueJobs } from 'twenty-sdk/logic-function';

import {
  INTERACTION_JOB_LIMITER,
  INTERACTION_JOB_RETRY_LIMIT,
} from 'src/constants/interaction-jobs';
import { APPLY_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type CalendarEventParticipantLink } from 'src/utils/apply-meeting-interactions';
import { type MessageParticipantLink } from 'src/utils/apply-message-interactions';
import { executeWithRetry } from 'src/utils/execute-with-retry';

export type InteractionJobPayload =
  | { kind: 'message'; links: MessageParticipantLink[] }
  | { kind: 'meeting'; links: CalendarEventParticipantLink[] };

export const enqueueInteractionJob = async (
  payload: InteractionJobPayload,
): Promise<void> => {
  if (payload.links.length === 0) {
    return;
  }

  await executeWithRetry(() =>
    enqueueJobs({
      logicFunctionUniversalIdentifier:
        APPLY_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload }],
      limiter: INTERACTION_JOB_LIMITER,
      retryLimit: INTERACTION_JOB_RETRY_LIMIT,
    }),
  );
};
