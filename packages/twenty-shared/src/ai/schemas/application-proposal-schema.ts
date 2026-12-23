import { z } from 'zod';

import { APPLICATION_BILLING_PRICE_CURRENCIES } from '@/application/constants/ApplicationBillingPriceCurrencies';
import { APPLICATION_BILLING_PRICE_UNITS } from '@/application/constants/ApplicationBillingPriceUnits';
import {
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from '@/application/roleManifestType';

type ApplicationProposalRole = Partial<
  Pick<
    RoleManifest,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllInboxChannels'
    | 'canAccessAllAgentChatChannels'
    | 'permissionFlagUniversalIdentifiers'
  >
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};

const applicationProposalRoleShapeSchema = z.looseObject({
  recordsPermissions: z.record(z.string(), z.unknown()),
});

// Snapshot taken when the change is proposed, so a later edit can be detected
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
      // Optional: proposals stored before free units existed do not carry it
      freeQuantity: z.number().nullable().optional(),
    }),
  ),
  // Optional: proposals stored before operation amounts existed do not carry them
  billingOperationAmounts: z
    .array(
      z.object({
        label: z.string(),
        creditsPerUnitMicro: z.number().nullable(),
      }),
    )
    .optional(),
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
