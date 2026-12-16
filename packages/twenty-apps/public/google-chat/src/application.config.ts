import { defineApplication } from 'twenty-sdk/define';

import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Google Chat',
  description:
    'Ask Twenty from Google Chat, in a direct message or by mentioning the app in a space. It answers as the workspace member whose email matches the Google account.',
  logo: 'public/google-chat.svg',
  author: 'Twenty',
  category: 'Communication',
  websiteUrl:
    'https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/public/google-chat',
  termsUrl: 'https://www.twenty.com/terms',
  emailSupport: 'contact@twenty.com',
  issueReportUrl: 'https://github.com/twentyhq/twenty/issues',
  galleryImages: [
    'public/gallery/google-chat-cover.png',
    'public/gallery/google-chat-in-twenty.png',
  ],
  serverVariables: {
    GOOGLE_CHAT_PROJECT_NUMBER: {
      description:
        'Number of the Google Cloud project that owns the Chat app. Google signs every event as the service agent of this project, so events of any other project are rejected.',
      isSecret: false,
      isRequired: false,
    },
    GOOGLE_CHAT_SERVICE_ACCOUNT_KEY: {
      description:
        'Whole JSON key file of a service account of that project. The app posts its replies as this account. One Chat app serves every workspace of this server.',
      isSecret: true,
      isRequired: false,
    },
  },
});
