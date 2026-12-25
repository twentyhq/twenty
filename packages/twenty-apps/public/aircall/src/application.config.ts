import { defineApplication, FieldType } from 'twenty-sdk/define';

import {
  AIRCALL_CONTACT_CREATION_POLICY,
  AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY,
} from 'src/constants/aircall-contact-creation-policy.constant';
import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  CONTACT_CREATION_POLICY_VARIABLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Aircall',
  description:
    'Log every Aircall phone call in Twenty as a Call, with its recording, transcript and summary.',
  logo: 'public/logo.svg',
  author: 'Twenty',
  category: 'Communication',
  websiteUrl:
    'https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/public/aircall',
  termsUrl: 'https://www.twenty.com/terms',
  emailSupport: 'contact@twenty.com',
  issueReportUrl: 'https://github.com/twentyhq/twenty/issues',
  // Aircall links to call audio in S3 buckets that it doesn't document, and they seem to differ by region
  allowedOutboundHosts: ['api.aircall.io', '*.amazonaws.com'],
  applicationVariables: {
    [AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY]: {
      universalIdentifier:
        CONTACT_CREATION_POLICY_VARIABLE_UNIVERSAL_IDENTIFIER,
      label: 'Create contacts',
      description: 'Add a new person when no one in Twenty has the number.',
      type: FieldType.SELECT,
      options: [
        {
          label: 'Outgoing and incoming calls',
          value: AIRCALL_CONTACT_CREATION_POLICY.outboundAndInbound,
        },
        {
          label: 'Outgoing calls',
          value: AIRCALL_CONTACT_CREATION_POLICY.outbound,
        },
        { label: 'Never', value: AIRCALL_CONTACT_CREATION_POLICY.none },
      ],
      isSecret: false,
      value: AIRCALL_CONTACT_CREATION_POLICY.outbound,
    },
  },
});
