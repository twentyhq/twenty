import { defineLogicFunction } from 'twenty-sdk/define';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import {
  REQUEST_BACKFILL_ROUTE_PATH,
  REQUESTED_BACKFILL_JOB_ID,
} from 'src/constants/backfill';
import {
  BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  REQUEST_BACKFILL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const handler = async (): Promise<{ enqueued: boolean }> => {
  const { enqueued } = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [{ payload: {}, jobId: REQUESTED_BACKFILL_JOB_ID }],
  });

  return { enqueued };
};

export default defineLogicFunction({
  universalIdentifier: REQUEST_BACKFILL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'request-backfill',
  description:
    'Queues the last-contact backfill when a member asks for it from the app settings.',
  timeoutSeconds: 15,
  handler,
  httpRouteTriggerSettings: {
    path: REQUEST_BACKFILL_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
});
