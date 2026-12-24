import { defineApplication } from 'twenty-sdk/define';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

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
});
