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
    UNIPILE_WEBHOOK_SECRET: {
      description:
        'Signing secret of the Unipile webhook endpoint pointing at this app.',
      isSecret: true,
      isRequired: true,
    },
    UNIPILE_HOSTED_AUTH_DOMAIN: {
      description:
        'Hostname verified under Custom domains in Unipile, such as auth.example.com, that serves the connection page instead of auth.unipile.com. Leave empty to use auth.unipile.com.',
      isSecret: false,
      isRequired: false,
    },
  },
});
