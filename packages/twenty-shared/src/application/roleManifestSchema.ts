import { z } from 'zod';

import {
  type RoleManifest,
  type RowLevelPermissionRulePredicateGroupManifest,
} from '@/application/roleManifestType';
import {
  applicationPermissionGrantSchema,
  recordsPermissionsGrantSchema,
} from '@/application/rolePermissionGrantsSchema';
import { inboxChannelPermissionFieldsSchema } from '@/application/internal/inboxChannelPermissionFieldsSchema';
import { RowLevelPermissionPredicateGroupLogicalOperator } from '@/types/RowLevelPermissionPredicateGroupLogicalOperator';
import { RowLevelPermissionPredicateOperand } from '@/types/RowLevelPermissionPredicateOperand';

const fieldRestrictionsManifestSchema = z.strictObject({
  unreadableFields: z.array(z.string()).optional(),
  uneditableFields: z.array(z.string()).optional(),
  fieldPermissionIdentifiers: z
    .array(
      z.strictObject({
        fieldUniversalIdentifier: z.string(),
        universalIdentifier: z.string(),
      }),
    )
    .optional(),
});

const rowLevelPermissionRulePredicateManifestSchema = z.strictObject({
  universalIdentifier: z.string(),
  fieldUniversalIdentifier: z.string(),
  relationFieldUniversalIdentifier: z.string().nullable().optional(),
  operand: z.enum(RowLevelPermissionPredicateOperand),
  value: z
    .union([
      z.string(),
      z.array(z.string()),
      z.boolean(),
      z.number(),
      z.record(z.string(), z.unknown()),
    ])
    .nullable()
    .optional(),
  subFieldName: z.string().nullable().optional(),
  workspaceMemberFieldUniversalIdentifier: z.string().nullable().optional(),
  workspaceMemberSubFieldName: z.string().nullable().optional(),
  workspaceMemberRelationFieldUniversalIdentifier: z
    .string()
    .nullable()
    .optional(),
  workspaceMemberRelationFilterFieldUniversalIdentifier: z
    .string()
    .nullable()
    .optional(),
  workspaceMemberRelationFilterValues: z
    .array(z.string())
    .nullable()
    .optional(),
  position: z.number().nullable().optional(),
});

const rowLevelPermissionRulePredicateGroupManifestSchema: z.ZodType<RowLevelPermissionRulePredicateGroupManifest> =
  z.strictObject({
    universalIdentifier: z.string(),
    logicalOperator: z.enum(RowLevelPermissionPredicateGroupLogicalOperator),
    position: z.number().nullable().optional(),
    predicates: z
      .array(rowLevelPermissionRulePredicateManifestSchema)
      .optional(),
    get predicateGroups() {
      return z
        .array(rowLevelPermissionRulePredicateGroupManifestSchema)
        .optional();
    },
  });

const rowLevelRecordsPermissionsManifestSchema = z.strictObject({
  universalIdentifier: z.string(),
  canReadRecords: z.boolean().optional(),
  canCreateRecords: z.boolean().optional(),
  canUpdateRecords: z.boolean().optional(),
  canSoftDeleteRecords: z.boolean().optional(),
  canDestroyRecords: z.boolean().optional(),
  predicates: z.array(rowLevelPermissionRulePredicateManifestSchema).optional(),
  predicateGroups: z
    .array(rowLevelPermissionRulePredicateGroupManifestSchema)
    .optional(),
  ...fieldRestrictionsManifestSchema.shape,
});

const objectRecordsPermissionsManifestSchema = z.strictObject({
  universalIdentifier: z.string().optional(),
  objectUniversalIdentifier: z.string(),
  ...recordsPermissionsGrantSchema.shape,
  rowLevelRecordsPermissions: z
    .array(rowLevelRecordsPermissionsManifestSchema)
    .optional(),
  ...fieldRestrictionsManifestSchema.shape,
});

export const roleManifestSchema = inboxChannelPermissionFieldsSchema
  .safeExtend({
    universalIdentifier: z.string(),
    label: z.string(),
    description: z.string().optional(),
    icon: z.string().optional(),
    canBeAssignedToUsers: z.boolean().optional(),
    canBeAssignedToAgents: z.boolean().optional(),
    canBeAssignedToApiKeys: z.boolean().optional(),
    canUpdateAllSettings: z.boolean().optional(),
    canAccessAllTools: z.boolean().optional(),
    canAccessAllApplications: z.boolean().optional(),
    applicationPermissions: z
      .array(applicationPermissionGrantSchema)
      .optional(),
    permissionFlagUniversalIdentifiers: z.array(z.string()).optional(),
    recordsPermissions: recordsPermissionsGrantSchema.extend({
      objects: z.array(objectRecordsPermissionsManifestSchema),
    }),
  })
  .strict() satisfies z.ZodType<RoleManifest>;
