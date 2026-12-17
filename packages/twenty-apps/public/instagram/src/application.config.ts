import { defineApplication } from 'twenty-sdk/define';

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Instagram',
  description:
    'Your Instagram conversations, on the people and companies they are about.',
  logo: 'public/instagram-logomark.svg',
  author: 'Twenty',
  category: 'Communication',
  emailSupport: 'contact@twenty.com',
  termsUrl: 'https://github.com/twentyhq/twenty?tab=License-1-ov-file#readme',
  websiteUrl: 'https://www.twenty.com',
  galleryImages: [
    'public/gallery/instagram-cover.png',
    'public/gallery/instagram-sync.png',
  ],
  billing: {
    description: '$7 per month per connected Instagram account',
    prices: [
      {
        universalIdentifier:
          INSTAGRAM_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
        label: 'Per connected account',
        description: 'Monthly price per connected Instagram account',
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
        'Account API key of the Unipile application Instagram accounts are connected through (dashboardv2.unipile.com).',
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
