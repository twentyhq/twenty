import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FieldPermissionService } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.service';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const restrictionSchema = (description: string) =>
  z.literal(false).nullable().optional().describe(description);

const upsertFieldPermissionsInputSchema = z.object({
  roleId: z.uuid().describe('Id of the role to restrict'),
  fieldPermissions: z
    .array(
      z.object({
        objectName: z
          .string()
          .optional()
          .describe('Object of the field, singular or plural (e.g. "person")'),
        objectMetadataId: z
          .uuid()
          .optional()
          .describe('Id of the object, instead of objectName'),
        fieldName: z
          .string()
          .optional()
          .describe('Field to restrict (e.g. "salary")'),
        fieldMetadataId: z
          .uuid()
          .optional()
          .describe('Id of the field, instead of fieldName'),
        rowLevelPermissionPredicateGroupId: z
          .uuid()
          .nullable()
          .optional()
          .describe(
            "Restrict the field only on the records a row-level rule matches: the id of that rule's top-level predicate group, from list_roles (includeRowLevelPermissionRules). Omit to restrict the field on every record of the object.",
          ),
        canReadFieldValue: restrictionSchema(
          'false hides the field (it reads as null). null removes the restriction. Omit to keep the current value.',
        ),
        canUpdateFieldValue: restrictionSchema(
          'false locks the field. null removes the restriction. Omit to keep the current value.',
        ),
      }),
    )
    .min(1)
    .describe(
      'Field restrictions to set. Restrictions not listed are kept as they are.',
    ),
});

@DefineTool({
  name: 'upsert_field_permissions',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_WRITE_ACCESS_POLICY,
  description: `Hide or lock fields for members with a role, on every record of an object or only on the records a row-level rule matches.

Only the listed fields change: set canReadFieldValue / canUpdateFieldValue to false to restrict, or both to null to lift the restriction. A hidden field is also locked.
Restricting a relation field on the whole object also restricts its inverse field on the related object.
On a rule, pass the rule's top-level predicate group as rowLevelPermissionPredicateGroupId: wrap the rule's conditions in one top-level group with upsert_row_level_permission_rules first if it has none. Required fields and morph relations cannot be restricted on a rule, and system objects cannot be restricted at all.
Read the current restrictions with list_roles. System-managed roles (like Admin) cannot be changed.`,
})
export class UpsertFieldPermissionsTool extends BaseTool<
  typeof upsertFieldPermissionsInputSchema
> {
  readonly inputSchema = upsertFieldPermissionsInputSchema;

  constructor(
    private readonly fieldPermissionService: FieldPermissionService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof upsertFieldPermissionsInputSchema
  >): Promise<ToolOutput> {
    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);

    const fieldPermissions =
      await this.fieldPermissionService.upsertFieldPermissions({
        workspaceId,
        input: {
          roleId: input.roleId,
          fieldPermissions: input.fieldPermissions.map(
            ({
              objectName,
              objectMetadataId,
              fieldName,
              fieldMetadataId,
              ...restrictions
            }) => {
              const resolvedObjectMetadataId =
                resolveObjectMetadataReferenceOrThrow({
                  objectMetadataId,
                  objectName,
                  flatObjectMetadataMaps,
                });

              return {
                ...restrictions,
                objectMetadataId: resolvedObjectMetadataId,
                fieldMetadataId: resolveFieldMetadataReferenceOrThrow({
                  fieldMetadataId,
                  fieldName,
                  objectMetadataId: resolvedObjectMetadataId,
                  flatObjectMetadataMaps,
                  flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
                }),
              };
            },
          ),
        },
      });

    return {
      success: true,
      message: `Field permissions updated (${fieldPermissions.length} restriction${fieldPermissions.length === 1 ? '' : 's'} on the listed fields)`,
      result: {
        roleId: input.roleId,
        fieldPermissions: fieldPermissions.map(
          ({
            objectMetadataId,
            fieldMetadataId,
            rowLevelPermissionPredicateGroupId,
            canReadFieldValue,
            canUpdateFieldValue,
          }) => ({
            objectMetadataId,
            fieldMetadataId,
            rowLevelPermissionPredicateGroupId,
            canReadFieldValue,
            canUpdateFieldValue,
          }),
        ),
      },
    };
  }
}
