import { BILLING_CHECKOUT_SESSION_QUERY_PARAM } from 'twenty-shared/constants';

const APP_WELCOME_URL = 'https://app.twenty.com/welcome';

const buildAppWelcomeUrlForPlan = (plan: string) =>
  `${APP_WELCOME_URL}?${BILLING_CHECKOUT_SESSION_QUERY_PARAM}=${encodeURIComponent(
    JSON.stringify({ plan, interval: 'Month', requirePaymentMethod: true }),
  )}`;

// Sections and data files never inline external URLs.
export const SITE_URLS: Record<
  | 'appWelcome'
  | 'appWelcomeEnterpriseV2'
  | 'appWelcomeOrganizationV2'
  | 'appWelcomeOrganizationV3'
  | 'appWelcomeProV2'
  | 'calBooking'
  | 'discord'
  | 'docsApi'
  | 'docsDevelopers'
  | 'docsGettingStarted'
  | 'docsMcp'
  | 'docsSelfHost'
  | 'docsSelfHostLicense'
  | 'docsUserGuide'
  | 'github'
  | 'githubIssues'
  | 'linkedin'
  | 'trustCenter'
  | 'x',
  string
> = {
  appWelcome: APP_WELCOME_URL,
  appWelcomeEnterpriseV2: buildAppWelcomeUrlForPlan('ENTERPRISE_V2'),
  appWelcomeOrganizationV2: buildAppWelcomeUrlForPlan('ORGANIZATION_V2'),
  appWelcomeOrganizationV3: buildAppWelcomeUrlForPlan('ORGANIZATION_V3'),
  appWelcomeProV2: buildAppWelcomeUrlForPlan('PRO_V2'),
  calBooking: 'https://cal.com/forms/f7841033-0a20-4958-8c92-4e34ec128a81',
  discord: 'https://discord.gg/cx5n4Jzs57',
  docsApi: 'https://docs.twenty.com/developers/extend/api',
  docsDevelopers: 'https://docs.twenty.com/developers/introduction',
  docsGettingStarted: 'https://docs.twenty.com/getting-started/introduction',
  docsMcp: 'https://docs.twenty.com/user-guide/ai/capabilities/mcp',
  docsSelfHost:
    'https://docs.twenty.com/developers/self-host/capabilities/docker-compose',
  docsSelfHostLicense:
    'https://docs.twenty.com/user-guide/billing/capabilities/pricing-plans#get-an-organization-key',
  docsUserGuide: 'https://docs.twenty.com/user-guide/introduction',
  github: 'https://github.com/twentyhq/twenty',
  githubIssues: 'https://github.com/twentyhq/twenty/issues',
  linkedin: 'https://www.linkedin.com/company/twenty',
  trustCenter: 'https://trust.twenty.com',
  x: 'https://x.com/twentycrm',
};
