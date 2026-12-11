import { enqueueJobs } from 'twenty-sdk/logic-function';

import { LINKEDIN_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinBackfillPersonFilesJobPayload } from 'src/logic-functions/types/linkedin-backfill-person-files-job-payload.type';

export const enqueueLinkedinBackfillPersonFilesJob = async (
  payload: LinkedinBackfillPersonFilesJobPayload,
): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      LINKEDIN_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `linkedin-backfill-person-files-${Date.parse(payload.importedBefore)}-${payload.pageIndex}`,
        payload,
      },
    ],
  });
};
