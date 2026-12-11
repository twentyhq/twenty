import { enqueueJobs } from 'twenty-sdk/logic-function';

import { WHATSAPP_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappBackfillPersonFilesJobPayload } from 'src/logic-functions/types/whatsapp-backfill-person-files-job-payload.type';

export const enqueueWhatsappBackfillPersonFilesJob = async (
  payload: WhatsappBackfillPersonFilesJobPayload,
): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      WHATSAPP_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: `whatsapp-backfill-person-files-${Date.parse(payload.importedBefore)}-${payload.pageIndex}`,
        payload,
      },
    ],
  });
};
