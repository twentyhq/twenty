import { enqueueJobs } from 'twenty-sdk/logic-function';

import { AIRCALL_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  AircallCallSyncService,
  type AircallCallSyncOutcome,
} from 'src/logic-functions/services/aircall-call-sync.service';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallRecordingImportJob } from 'src/logic-functions/types/aircall-recording-import-job.type';

export const saveAircallCallAndQueueAudioOrThrow = async ({
  call,
  connectedAccountId,
  shouldUpdateExistingCall,
  canCreatePerson,
  audioJobId,
}: {
  call: AircallCall;
  connectedAccountId: string;
  shouldUpdateExistingCall: boolean;
  canCreatePerson: boolean;
  audioJobId: string;
}): Promise<AircallCallSyncOutcome> => {
  const outcome = await new AircallCallSyncService().saveCallOrThrow({
    call,
    shouldUpdateExistingCall,
    canCreatePerson,
  });

  if (outcome === 'SAVED' && (call.hasRecording || call.hasVoicemail)) {
    const payload: AircallRecordingImportJob = {
      connectedAccountId,
      aircallCallId: call.id,
    };

    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        AIRCALL_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload, jobId: audioJobId }],
    });
  }

  return outcome;
};
