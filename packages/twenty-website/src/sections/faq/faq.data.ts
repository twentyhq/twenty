import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

export type FaqQuestion = {
  question: MessageDescriptor;
  answer: MessageDescriptor;
};

const COMMON_QUESTIONS: readonly FaqQuestion[] = [
  {
    question: msg`Is Twenty really open-source?`,
    answer: msg`Yes. Twenty is the #1 Open Source CRM on GitHub. You can self-host to fully own your infrastructure, or run it on our managed cloud for a zero-ops setup.`,
  },
  {
    question: msg`How long does it take to get started?`,
    answer: msg`Sign up for Cloud in under a minute and start your 30-day trial. For larger rollouts, our team can support you along the way. Reach out to discuss what you need.`,
  },
  {
    question: msg`Can I migrate from Salesforce or HubSpot?`,
    answer: msg`Yes. Import your data via CSV, or use our API for 50,000+ records. Our partners can handle the full migration for you.`,
  },
  {
    question: msg`Do I need a developer to customize Twenty?`,
    answer: msg`No. Build custom objects, fields, views, and no-code workflows straight from Settings. Unlimited, no extra charge.`,
  },
  {
    question: msg`Can developers extend Twenty with code?`,
    answer: msg`Yes, with our Apps framework. Scaffold an extension with \`npx twenty@latest app init my-app\` and ship custom objects, server-side logic functions, React components that render inside Twenty’s UI, AI skills and agents, views, and navigation, all in TypeScript, deployable to any workspace.`,
  },
  {
    question: msg`Does Twenty work with Claude, ChatGPT, and Cursor?`,
    answer: msg`Yes. Every Cloud workspace ships with a native MCP server. Connect your AI assistant via OAuth and it can read and write your CRM data in natural language.`,
  },
];

const PRICE_QUESTION = msg`What does Twenty cost?`;

export const FAQ_QUESTIONS: Record<
  'pricing' | 'default',
  readonly FaqQuestion[]
> = {
  pricing: [
    ...COMMON_QUESTIONS,
    {
      question: PRICE_QUESTION,
      answer: msg`With annual billing, Cloud costs $9 for Pro, $19 for Organization and $39 for Enterprise per user per month. Dedicated Cloud is a paid add-on for Cloud Enterprise. For self-hosting, Pro is free and Organization costs $19 per user per month with annual billing and supports up to 50 seats. Contact us for self-hosted Enterprise pricing and support options.`,
    },
    {
      question: msg`Which plans include single sign-on (SSO)?`,
      answer: msg`On Cloud, only Enterprise includes SSO. When you self-host, both Organization and Enterprise include SSO via SAML or OIDC. Both hosting options include SCIM provisioning on Enterprise only.`,
    },
  ],

  default: [
    ...COMMON_QUESTIONS,
    {
      question: PRICE_QUESTION,
      answer: msg`Cloud Pro is $9/user/month and Organization is $39/user/month, billed yearly. Organization adds 5x more AI usage per member, custom roles with field and row-level permissions, and SSO. Self-hosting the open source core is free.`,
    },
  ],
};
