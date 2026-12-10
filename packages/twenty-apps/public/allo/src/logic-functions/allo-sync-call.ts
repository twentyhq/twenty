import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  enqueueJobs,
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
} from 'twenty-sdk/logic-function';

import { ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloSyncCallFailureHandler } from 'src/logic-functions/handlers/allo-sync-call-failure-handler';
import { alloSyncCallHandler } from 'src/logic-functions/handlers/allo-sync-call-handler';
import { type AlloSyncCallPayload } from 'src/logic-functions/types/allo-sync-call-payload.type';

export default defineLogicFunction({
  universalIdentifier: ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-sync-call',
  description:
    'Writes a finished Allo call as a Call, with its two participants, filed on the people whose phone number matches. Tries again later while Twenty cannot save it.',
  timeoutSeconds: 60,
  // enqueueJobs defaults to no retry, and this function is enqueued only that way
  retryLimit: 3,
  handler: (payload: AlloSyncCallPayload) =>
    alloSyncCallHandler({
      payload,
      applicationId: process.env.APPLICATION_ID,
      coreApiClient: new CoreApiClient({ runAs: 'application' }),
    }),
  onJobFailure: (
    failure: LogicFunctionJobFailure<unknown>,
    { retryCount, maxRetries }: LogicFunctionExecutionContext,
  ) =>
    alloSyncCallFailureHandler({
      failure,
      retry: { retryCount, maxRetries },
      enqueueJobs,
    }),
});
