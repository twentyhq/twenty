import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';

import { ALLO_PUSH_COMPANIES_ON_COMPANY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloPushCompaniesHandler } from 'src/logic-functions/handlers/allo-push-companies-handler';

const COMPANY = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company;

export default defineLogicFunction({
  universalIdentifier:
    ALLO_PUSH_COMPANIES_ON_COMPANY_UPDATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-push-companies-on-company-updated',
  description:
    'Updates a company in Allo when its name or website changes in Twenty.',
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: COMPANY.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      COMPANY.fields.name.universalIdentifier,
      COMPANY.fields.domainName.universalIdentifier,
    ],
    batchMode: true,
  },
  handler: alloPushCompaniesHandler,
});
