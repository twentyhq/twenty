import { z } from 'zod';

import { inboxChannelPermissionFieldsSchema } from '@/application/internal/inboxChannelPermissionFieldsSchema';
import { type RecordsPermissions } from '@/application/recordsPermissionActionType';

export const recordsPermissionsGrantSchema = z.strictObject({
  canReadAllRecords: z.boolean().optional(),
  canCreateAllRecords: z.boolean().optional(),
  canUpdateAllRecords: z.boolean().optional(),
  canSoftDeleteAllRecords: z.boolean().optional(),
  canDestroyAllRecords: z.boolean().optional(),
}) satisfies z.ZodType<Partial<RecordsPermissions>>;

export const objectRecordsPermissionsGrantSchema =
  recordsPermissionsGrantSchema.extend({
    objectUniversalIdentifier: z.string(),
    unreadableFields: z.array(z.string()).optional(),
    uneditableFields: z.array(z.string()).optional(),
  });

export const roleRecordsPermissionsGrantSchema =
  recordsPermissionsGrantSchema.extend({
    objects: z.array(objectRecordsPermissionsGrantSchema).optional(),
  });

export const applicationPermissionGrantSchema = z.strictObject({
  applicationUniversalIdentifier: z.string(),
  canAccessApplication: z.boolean(),
  canAccessAllPermissionFlags: z.boolean(),
});

export const rolePermissionGrantsSchema = inboxChannelPermissionFieldsSchema
  .safeExtend({
    recordsPermissions: roleRecordsPermissionsGrantSchema.optional(),
    canUpdateAllSettings: z.boolean().optional(),
    canAccessAllTools: z.boolean().optional(),
    canAccessAllApplications: z.boolean().optional(),
    applicationPermissions: z
      .array(applicationPermissionGrantSchema)
      .optional(),
    permissionFlagUniversalIdentifiers: z.array(z.string()).optional(),
  })
  .strict();

export type RecordsPermissionsGrant = z.infer<
  typeof recordsPermissionsGrantSchema
>;

export type ObjectRecordsPermissionsGrant = z.infer<
  typeof objectRecordsPermissionsGrantSchema
>;

export type RoleRecordsPermissionsGrant = z.infer<
  typeof roleRecordsPermissionsGrantSchema
>;

export type ApplicationPermissionGrant = z.infer<
  typeof applicationPermissionGrantSchema
>;

export type RolePermissionGrants = z.infer<typeof rolePermissionGrantsSchema>;
