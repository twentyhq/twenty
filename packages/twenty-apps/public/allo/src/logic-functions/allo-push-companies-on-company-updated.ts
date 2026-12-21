import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_PUSH_COMPANIES_ON_COMPANY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushCompaniesHandler } from 'src/logic-functions/handlers/allo-push-companies-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_PUSH_COMPANIES_ON_COMPANY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-companies-on-company-updated',
  description:
    'Updates a company in Allo when its name or website changes in Twenty.',
  databaseEventTriggerSettings: {
    eventName: 'company.updated',
    updatedFields: ['name', 'domainName'],
    batchMode: true,
  },
  handler: alloPushCompaniesHandler,
});
