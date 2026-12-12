import { z } from 'zod';

import {
  APPLICATION_BILLING_PRICE_CURRENCIES,
  APPLICATION_BILLING_PRICE_UNITS,
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from '@/application';

type ApplicationProposalRole = Partial<
  Pick<
    RoleManifest,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllAgentChatChannels'
    | 'permissionFlagUniversalIdentifiers'
  >
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};

const applicationProposalRoleShapeSchema = z.looseObject({
  recordsPermissions: z.record(z.string(), z.unknown()),
});

// Snapshot of what an application change does, taken when the AI proposes it,
// so the person approves the app exactly as it was described to them
export const applicationProposalSchema = z.object({
  action: z.enum(['install', 'uninstall', 'updateVariable']),
  universalIdentifier: z.string(),
  name: z.string(),
  description: z.string().optional(),
  author: z.string().optional(),
  logoUrl: z.string().optional(),
  version: z.string().optional(),
  isReviewedByTwenty: z.boolean(),
  hasMcpServers: z.boolean(),
  role: z
    .custom<ApplicationProposalRole>(
      (value) => applicationProposalRoleShapeSchema.safeParse(value).success,
    )
    .optional(),
  objects: z.array(
    z.object({
      universalIdentifier: z.string(),
      labelPlural: z.string(),
    }),
  ),
  requestedCapabilities: z.array(z.string()),
  requestedIframeMediaPermissions: z.array(
    z.object({
      origin: z.string(),
      microphone: z.boolean(),
      camera: z.boolean(),
    }),
  ),
  billsCredits: z.boolean(),
  billingPrices: z.array(
    z.object({
      amountCents: z.number(),
      currency: z.enum(APPLICATION_BILLING_PRICE_CURRENCIES),
      per: z.enum(APPLICATION_BILLING_PRICE_UNITS).nullable(),
    }),
  ),
  pricingDescription: z.string().optional(),
  variablesToConfigure: z.array(
    z.object({
      key: z.string(),
      label: z.string(),
      isSecret: z.boolean(),
      isRequired: z.boolean(),
    }),
  ),
  variable: z
    .object({
      key: z.string(),
      label: z.string(),
      currentValue: z.string().optional(),
    })
    .optional(),
  settingsUrl: z.string().optional(),
});
