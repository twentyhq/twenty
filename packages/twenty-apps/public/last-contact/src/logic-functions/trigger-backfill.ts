import { defineLogicFunction } from 'twenty-sdk/define';
import { enqueueJobs } from 'twenty-sdk/logic-function';

import { MANUAL_BACKFILL_JOB_ID } from 'src/constants/backfill';
import {
  BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  TRIGGER_BACKFILL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

const handler = async (): Promise<{ message: string }> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [{ payload: {}, jobId: MANUAL_BACKFILL_JOB_ID }],
  });

  return {
    message:
      'Backfill requested. Last contact fields on people, companies and opportunities will update in the background.',
  };
};

export default defineLogicFunction({
  universalIdentifier: TRIGGER_BACKFILL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'trigger-last-contact-backfill',
  description:
    'Starts the Last contact backfill, which recomputes Last contact, Last outbound, Last inbound, Last contact by and Last contact item on people, companies and opportunities from all synced emails, messages and meetings. Use it when the user asks to backfill, recompute or refresh last contact. It runs in the background and takes from minutes to hours depending on the workspace size.',
  timeoutSeconds: 30,
  toolTriggerSettings: {},
  handler,
});
