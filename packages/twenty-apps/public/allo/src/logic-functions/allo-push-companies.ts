import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_PUSH_TIMEOUT_SECONDS } from 'src/constants/allo-push.constant';
import { ALLO_PUSH_COMPANIES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushCompaniesJobHandler } from 'src/logic-functions/handlers/allo-push-companies-job-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_PUSH_COMPANIES_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-companies',
  description:
    'Updates the name and website of companies already in Allo, retrying when Allo is busy.',
  timeoutSeconds: ALLO_PUSH_TIMEOUT_SECONDS,
  handler: alloPushCompaniesJobHandler,
});
