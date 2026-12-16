import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS } from 'src/constants/allo-link-past-calls-timeout-seconds.constant';
import { ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloLinkPastCallsJobHandler } from 'src/logic-functions/handlers/allo-link-past-calls-job-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_LINK_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-link-past-calls',
  description:
    'Files earlier Allo calls on people whose phone numbers were just saved, retrying after the API rate window.',
  timeoutSeconds: ALLO_LINK_PAST_CALLS_TIMEOUT_SECONDS,
  handler: alloLinkPastCallsJobHandler,
});
