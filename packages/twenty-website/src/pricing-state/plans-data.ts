import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import {
  IconChecklist,
  IconCloudLock,
  IconDatabase,
  IconHeadset,
  IconHistory,
  IconKey,
  IconLayoutDashboard,
  IconLock,
  IconMessages,
  IconRobot,
  IconShoppingBag,
  IconTool,
  IconUser,
  IconUsers,
  IconWallet,
  type IconComponent,
} from '@/icons';
import { doNotTranslate } from 'twenty-shared/i18n';

import { SITE_URLS } from '@/platform/site-urls';
import {
  type PlansBillingPeriod,
  type PlansHostingMode,
} from './pricing-state-context';

export type { PlansBillingPeriod } from './pricing-state-context';
export type PlansTierId = 'enterprise' | 'organization' | 'pro';

export type PlanPrice = {
  prefix: string;
  suffix: MessageDescriptor;
  value: number;
};

export type PlanFeatureLogo = {
  alt: string;
  shape: 'circle' | 'square';
  src: string;
};

export type PlanFeatureLogos =
  | [PlanFeatureLogo]
  | [PlanFeatureLogo, PlanFeatureLogo]
  | [PlanFeatureLogo, PlanFeatureLogo, PlanFeatureLogo];

export type PlanFeatureVisual =
  | { icon: IconComponent; kind: 'icon' }
  | { kind: 'logos'; logos: PlanFeatureLogos };

export type PlanFeature = {
  alignToBottom?: boolean;
  isPaidAddOn?: boolean;
  description: MessageDescriptor;
  title: MessageDescriptor;
  visual: PlanFeatureVisual;
};

type PlansTierCell = {
  features: PlanFeature[];
  price: PlanPrice | 'contact';
};

type PlansTier = {
  cells: Record<PlansHostingMode, Record<PlansBillingPeriod, PlansTierCell>>;
  ctaHref: Partial<Record<PlansHostingMode, string>>;
  featuresIntro: Record<PlansHostingMode, MessageDescriptor>;
  heading: Record<PlansHostingMode, MessageDescriptor>;
  icon: {
    alt: string;
    artwork: Record<PlansHostingMode, { src: string; widthPx: number }>;
  };
  tagline: Record<PlansHostingMode, MessageDescriptor>;
};

const PLAN_LOGOS = {
  callRecorder: {
    alt: doNotTranslate('Call Recorder'),
    shape: 'square',
    src: '/images/pricing/plans/apps/call-recorder.svg',
  },
  google: {
    alt: doNotTranslate('Google'),
    shape: 'circle',
    src: '/images/shared/companies/logos/google.webp',
  },
  linkedin: {
    alt: doNotTranslate('LinkedIn'),
    shape: 'square',
    src: '/images/shared/companies/logos/linkedin.webp',
  },
  microsoft: {
    alt: doNotTranslate('Microsoft'),
    shape: 'square',
    src: '/images/shared/companies/logos/microsoft.svg',
  },
} satisfies Record<string, PlanFeatureLogo>;

const CUSTOMIZABLE_CRM: PlanFeature = {
  title: msg`Fully custom data model`,
  description: msg`Create your own objects, fields and views`,
  visual: { kind: 'icon', icon: IconDatabase },
};

const UNLIMITED_DASHBOARDS: PlanFeature = {
  title: msg`Unlimited dashboards`,
  description: msg`Track pipeline value by stage and owner`,
  visual: { kind: 'icon', icon: IconLayoutDashboard },
};

const PRO_FEATURES_CLOUD: PlanFeature[] = [
  {
    title: msg`Emails and meetings`,
    description: msg`Google and Microsoft email and calendar sync`,
    visual: {
      kind: 'logos',
      logos: [PLAN_LOGOS.google, PLAN_LOGOS.microsoft],
    },
  },
  CUSTOMIZABLE_CRM,
  {
    title: msg`AI agents`,
    description: msg`Score leads and draft follow-up emails`,
    visual: { kind: 'icon', icon: IconRobot },
  },
  UNLIMITED_DASHBOARDS,
  {
    title: msg`App marketplace`,
    description: msg`Browse and install apps in your workspace`,
    visual: { kind: 'icon', icon: IconShoppingBag },
  },
];

const PRO_FEATURES_SELF_HOST: PlanFeature[] = [
  {
    title: msg`A complete open-source CRM`,
    description: msg`Custom objects, pipelines, automations and apps`,
    visual: { kind: 'icon', icon: IconTool },
  },
  UNLIMITED_DASHBOARDS,
  {
    title: msg`Community support`,
    description: msg`Ask questions on Discord`,
    visual: { kind: 'icon', icon: IconMessages },
  },
  {
    alignToBottom: true,
    title: msg`Up to 5 workspaces`,
    description: msg`Unlimited users`,
    visual: { kind: 'icon', icon: IconUsers },
  },
];

const PERMISSIONS: PlanFeature = {
  title: msg`Full permissions`,
  description: msg`Control who can see and edit each record`,
  visual: { kind: 'icon', icon: IconLock },
};

const VALIDATION_RULES: PlanFeature = {
  title: msg`Validation rules`,
  description: msg`Require a deal amount before marking it won`,
  visual: { kind: 'icon', icon: IconChecklist },
};

const AUDIT_LOGS: PlanFeature = {
  title: msg`Audit logs`,
  description: msg`Track activity across your workspace`,
  visual: { kind: 'icon', icon: IconHistory },
};

const SINGLE_SIGN_ON: PlanFeature = {
  title: msg`Single sign-on (SSO)`,
  description: msg`Connect your identity provider via SAML or OIDC`,
  visual: { kind: 'icon', icon: IconKey },
};

const SCIM_PROVISIONING: PlanFeature = {
  title: msg`SCIM provisioning`,
  description: msg`Sync users with your directory`,
  visual: { kind: 'icon', icon: IconUsers },
};

const ORGANIZATION_FEATURES_CLOUD: PlanFeature[] = [
  {
    title: msg`Call recording`,
    description: msg`Free hours shared across your workspace`,
    visual: { kind: 'logos', logos: [PLAN_LOGOS.callRecorder] },
  },
  {
    title: msg`LinkedIn messaging`,
    description: msg`Sync your LinkedIn conversations with Twenty`,
    visual: {
      kind: 'logos',
      logos: [PLAN_LOGOS.linkedin],
    },
  },
  PERMISSIONS,
  VALIDATION_RULES,
  {
    title: msg`Spending controls`,
    description: msg`Set usage limits for team members and apps`,
    visual: { kind: 'icon', icon: IconWallet },
  },
];

const ORGANIZATION_FEATURES_SELF_HOST: PlanFeature[] = [
  PERMISSIONS,
  VALIDATION_RULES,
  AUDIT_LOGS,
  SINGLE_SIGN_ON,
  {
    alignToBottom: true,
    title: msg`Up to 50 users`,
    description: msg`Unlimited workspaces`,
    visual: { kind: 'icon', icon: IconUsers },
  },
];

const ENTERPRISE_FEATURES_CLOUD: PlanFeature[] = [
  SINGLE_SIGN_ON,
  AUDIT_LOGS,
  {
    title: msg`Index management`,
    description: msg`Speed up queries with custom indexes`,
    visual: { kind: 'icon', icon: IconDatabase },
  },
  SCIM_PROVISIONING,
  {
    isPaidAddOn: true,
    title: msg`Dedicated Cloud`,
    description: msg`Dedicated compute and single-tenant isolation`,
    visual: { kind: 'icon', icon: IconCloudLock },
  },
];

const ENTERPRISE_FEATURES_SELF_HOST: PlanFeature[] = [
  {
    title: msg`Dedicated onboarding contact at Twenty`,
    description: msg`Even when a partner handles your integration`,
    visual: { kind: 'icon', icon: IconUser },
  },
  {
    title: msg`Custom SLA for bugs and incidents`,
    description: msg`Agree on post-launch support terms with Twenty`,
    visual: { kind: 'icon', icon: IconHeadset },
  },
  SCIM_PROVISIONING,
  {
    alignToBottom: true,
    title: msg`Unlimited users`,
    description: msg`Unlimited workspaces`,
    visual: { kind: 'icon', icon: IconUsers },
  },
];

export const PLANS_DATA: Record<PlansTierId, PlansTier> = {
  enterprise: {
    cells: {
      cloud: {
        monthly: {
          features: ENTERPRISE_FEATURES_CLOUD,
          price: { value: 52, prefix: '$', suffix: msg`/user/month` },
        },
        yearly: {
          features: ENTERPRISE_FEATURES_CLOUD,
          price: { value: 39, prefix: '$', suffix: msg`/user/month` },
        },
      },
      selfHost: {
        monthly: {
          features: ENTERPRISE_FEATURES_SELF_HOST,
          price: 'contact',
        },
        yearly: {
          features: ENTERPRISE_FEATURES_SELF_HOST,
          price: 'contact',
        },
      },
    },
    ctaHref: {
      cloud: SITE_URLS.appWelcomeEnterpriseV2,
    },
    featuresIntro: {
      cloud: msg`Everything in Organization, plus`,
      selfHost: msg`Everything in Organization, plus`,
    },
    heading: { cloud: msg`Enterprise`, selfHost: msg`Enterprise` },
    icon: {
      alt: 'Enterprise plan icon',
      artwork: {
        cloud: { src: '/images/pricing/plans/enterprise.webp', widthPx: 55 },
        selfHost: {
          src: '/images/pricing/plans/server-satellite.webp',
          widthPx: 64,
        },
      },
    },
    tagline: {
      cloud: msg`More control and priority support.`,
      selfHost: msg`For company-wide rollouts.`,
    },
  },
  organization: {
    cells: {
      cloud: {
        monthly: {
          features: ORGANIZATION_FEATURES_CLOUD,
          price: { value: 25, prefix: '$', suffix: msg`/user/month` },
        },
        yearly: {
          features: ORGANIZATION_FEATURES_CLOUD,
          price: { value: 19, prefix: '$', suffix: msg`/user/month` },
        },
      },
      selfHost: {
        monthly: {
          features: ORGANIZATION_FEATURES_SELF_HOST,
          price: { value: 25, prefix: '$', suffix: msg`/user/month` },
        },
        yearly: {
          features: ORGANIZATION_FEATURES_SELF_HOST,
          price: { value: 19, prefix: '$', suffix: msg`/user/month` },
        },
      },
    },
    ctaHref: {
      cloud: SITE_URLS.appWelcomeOrganizationV3,
      selfHost: SITE_URLS.docsSelfHostLicense,
    },
    featuresIntro: {
      cloud: msg`Everything in Pro, plus`,
      selfHost: msg`All Pro features, plus`,
    },
    heading: { cloud: msg`Organization`, selfHost: msg`Organization` },
    icon: {
      alt: 'Organization plan icon',
      artwork: {
        cloud: { src: '/images/pricing/plans/organization.webp', widthPx: 75 },
        selfHost: {
          src: '/images/pricing/plans/three-servers.webp',
          widthPx: 64,
        },
      },
    },
    tagline: {
      cloud: msg`Control access and keep data accurate.`,
      selfHost: msg`Manage access across teams.`,
    },
  },
  pro: {
    cells: {
      cloud: {
        monthly: {
          features: PRO_FEATURES_CLOUD,
          price: { value: 12, prefix: '$', suffix: msg`/user/month` },
        },
        yearly: {
          features: PRO_FEATURES_CLOUD,
          price: { value: 9, prefix: '$', suffix: msg`/user/month` },
        },
      },
      selfHost: {
        monthly: {
          features: PRO_FEATURES_SELF_HOST,
          price: { value: 0, prefix: '$', suffix: msg`/user/month` },
        },
        yearly: {
          features: PRO_FEATURES_SELF_HOST,
          price: { value: 0, prefix: '$', suffix: msg`/user/month` },
        },
      },
    },
    ctaHref: {
      cloud: SITE_URLS.appWelcomeProV2,
      selfHost: SITE_URLS.docsSelfHost,
    },
    featuresIntro: { cloud: msg`Includes`, selfHost: msg`Includes` },
    heading: { cloud: msg`Pro`, selfHost: msg`Pro` },
    icon: {
      alt: 'Pro plan icon',
      artwork: {
        cloud: { src: '/images/pricing/plans/pro.webp', widthPx: 57 },
        selfHost: {
          src: '/images/pricing/plans/retro-desktop.webp',
          widthPx: 64,
        },
      },
    },
    tagline: {
      cloud: msg`For one team, hosted by Twenty.`,
      selfHost: msg`Free and open source on your own servers.`,
    },
  },
};
