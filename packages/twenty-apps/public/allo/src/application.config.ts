import { defineApplication } from 'twenty-sdk/define';

import {
  ALLO_API_KEY_VARIABLE_UNIVERSAL_IDENTIFIER,
  ALLO_WEBHOOK_SECRET_VARIABLE_UNIVERSAL_IDENTIFIER,
  APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Allo',
  description:
    'Log every Allo phone call in Twenty, filed on the people you talked to.',
  author: 'Twenty',
  category: 'Communication',
  websiteUrl:
    'https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/public/allo',
  termsUrl: 'https://www.twenty.com/terms',
  emailSupport: 'contact@twenty.com',
  issueReportUrl: 'https://github.com/twentyhq/twenty/issues',
  applicationVariables: {
    ALLO_API_KEY: {
      universalIdentifier: ALLO_API_KEY_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Allo API key',
      description: 'API key from your Allo account.',
      isSecret: true,
    },
    ALLO_WEBHOOK_SECRET: {
      universalIdentifier: ALLO_WEBHOOK_SECRET_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Allo webhook secret',
      description: 'Signing secret of the Allo webhook that points at Twenty.',
      isSecret: true,
    },
  },
});
