import { z } from 'zod';

// the scope shape before recordsPermissions, still sent by apps built against older SDKs
export const legacyAiRunScopeSchema = z.strictObject({
  canReadAllObjectRecords: z.boolean().optional(),
  canUpdateAllObjectRecords: z.boolean().optional(),
  canSoftDeleteAllObjectRecords: z.boolean().optional(),
  canDestroyAllObjectRecords: z.boolean().optional(),
  canUpdateAllSettings: z.boolean().optional(),
  canAccessAllTools: z.boolean().optional(),
  objectPermissions: z
    .array(
      z.strictObject({
        objectUniversalIdentifier: z.string(),
        canReadObjectRecords: z.boolean().optional(),
        canUpdateObjectRecords: z.boolean().optional(),
        canSoftDeleteObjectRecords: z.boolean().optional(),
        canDestroyObjectRecords: z.boolean().optional(),
      }),
    )
    .optional(),
  fieldPermissions: z
    .array(
      z.strictObject({
        objectUniversalIdentifier: z.string(),
        fieldUniversalIdentifier: z.string(),
        canReadFieldValue: z.boolean().optional(),
        canUpdateFieldValue: z.boolean().optional(),
      }),
    )
    .optional(),
  permissionFlagUniversalIdentifiers: z.array(z.string()).optional(),
});
