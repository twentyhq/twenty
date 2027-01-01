import { defineApplication } from 'twenty-sdk/define';

import {
  APPLICATION_UNIVERSAL_IDENTIFIER,
  TELEGRAM_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: 'Telegram',
  description:
    'Your Telegram conversations on the people and companies they are about, and Twenty in a direct message with the bot.',
  logo: 'public/telegram.svg',
  author: 'Twenty',
  category: 'Communication',
  websiteUrl:
    'https://github.com/twentyhq/twenty/tree/main/packages/twenty-apps/public/telegram',
  termsUrl: 'https://www.twenty.com/terms',
  emailSupport: 'contact@twenty.com',
  issueReportUrl: 'https://github.com/twentyhq/twenty/issues',
  galleryImages: [
    'public/gallery/telegram-cover.png',
    'public/gallery/telegram-in-twenty.png',
  ],
  billing: {
    description: '$7 per month per connected Telegram account',
    prices: [
      {
        universalIdentifier:
          TELEGRAM_CONNECTED_ACCOUNT_PRICE_UNIVERSAL_IDENTIFIER,
        label: 'Per connected account',
        description: 'Monthly price per connected Telegram account',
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
        'Account API key of the Unipile application Telegram accounts are connected through (dashboardv2.unipile.com).',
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
    TELEGRAM_BOT_TOKEN: {
      description:
        'Token of the Telegram bot, from @BotFather. One bot serves every workspace of this server. Leave empty to only sync conversations.',
      isSecret: true,
      isRequired: false,
    },
    TELEGRAM_WEBHOOK_SECRET: {
      description:
        'Random string of 1 to 256 characters among A-Z, a-z, 0-9, _ and -. Telegram sends it back with every update so forged requests are rejected.',
      isSecret: true,
      isRequired: false,
    },
  },
});
