import { defineApplication } from 'twenty-sdk/define';

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  LINKEDIN_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'LinkedIn',
  description:
    'Your LinkedIn conversations, on the people and companies they are about.',
  logo: 'public/linkedin-logomark.svg',
  author: 'Twenty',
  category: 'Communication',
  emailSupport: 'contact@twenty.com',
  termsUrl: 'https://github.com/twentyhq/twenty?tab=License-1-ov-file#readme',
  websiteUrl: 'https://www.twenty.com',
  galleryImages: ['public/gallery/linkedin-cover.png'],
  // Unipile, and the LinkedIn CDN that profile pictures are downloaded from
  allowedOutboundHosts: ['api.unipile.com', '*.licdn.com'],
  billing: {
    description: '$7 per month per connected LinkedIn account',
    prices: [
      {
        universalIdentifier:
          LINKEDIN_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
        label: 'Per connected account',
        description: 'Monthly price per connected LinkedIn account',
        type: 'RECURRING',
        billingPeriod: 'MONTHLY',
        amountCents: 700,
        currency: 'USD',
        per: 'CONNECTED_ACCOUNT',
      },
    ],
  },
  serverVariables: {
    UNIPILE_API_KEY: {
      description:
        'Account API key of the Unipile application LinkedIn accounts are connected through (dashboardv2.unipile.com).',
      isSecret: true,
      isRequired: true,
    },
    UNIPILE_SERVICE_API_KEY: {
      description:
        'Optional Service API key of the same Unipile application. Lets each workspace link its accounts in its own Unipile Scope, so one LinkedIn account can be connected in several workspaces.',
      isSecret: true,
      isRequired: false,
    },
    UNIPILE_WEBHOOK_SECRET: {
      description:
        'Signing secret of the Unipile webhook endpoint pointing at this app.',
      isSecret: true,
      isRequired: true,
    },
  },
});
