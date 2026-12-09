import { isNonEmptyString } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const predicateValueSchema = z
  .union([
    z.string(),
    z.array(z.string()),
    z.boolean(),
    z.number(),
    z.record(z.string(), z.unknown()),
    z.null(),
  ])
  .optional()
  .describe(
    'Static value to compare the field against. Omit when using workspaceMemberFieldName or a value-less operand (IS_EMPTY, IS_IN_PAST, ...).',
  );

const rowLevelPermissionPredicateSchema = z.object({
  id: z
    .uuid()
    .optional()
    .describe(
      'Id of an existing predicate to update. Omit to create a new one.',
    ),
  fieldName: z
    .string()
    .optional()
    .describe(
      'Field the predicate compares (e.g. "owner"): a field of the target object, or of the related records when relationFieldName is set',
    ),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe('Id of the field, instead of fieldName'),
  relationFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Relation field of the target object. When set, fieldName names a field of the records related through it, and the predicate matches when any of them matches.',
    ),
  relationFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe('Id of the relation field, instead of relationFieldName'),
  operand: z
    .enum(RowLevelPermissionPredicateOperand)
    .describe('Comparison operator'),
  value: predicateValueSchema,
  subFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Sub-field for composite fields (e.g. "firstName" of a FULL_NAME field)',
    ),
  workspaceMemberFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Dynamic comparison: a field of the workspaceMember object whose value for the CURRENT user is substituted at query time, or of the records reached through workspaceMemberRelationFieldName. Use "id" to express "matches the current user", or a many-to-one relation field to compare against a relation on the record pointing at the same object.',
    ),
  workspaceMemberFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Id of the workspaceMember field, instead of workspaceMemberFieldName',
    ),
  workspaceMemberSubFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Sub-field of the workspace member field when it is a composite field',
    ),
  workspaceMemberRelationFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'One-to-many relation field of the workspaceMember object. When set, workspaceMemberFieldName names a field of the records related to the CURRENT user through it, and the predicate matches when the record field equals the value of any of them (e.g. "opportunities of the teams I belong to").',
    ),
  workspaceMemberRelationFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Id of the workspaceMember relation field, instead of workspaceMemberRelationFieldName',
    ),
  workspaceMemberRelationFilterFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Select, text or boolean field of the records reached through workspaceMemberRelationFieldName, used to keep only some of them. Set with workspaceMemberRelationFilterValues.',
    ),
  workspaceMemberRelationFilterFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Id of the filter field, instead of workspaceMemberRelationFilterFieldName',
    ),
  workspaceMemberRelationFilterValues: z
    .array(z.string())
    .nullable()
    .optional()
    .describe(
      'Values of workspaceMemberRelationFilterFieldName to keep, e.g. ["CONFIRMED"]',
    ),
  position: z
    .number()
    .nullable()
    .optional()
    .describe('Position of this predicate within its rule or group'),
});

type RowLevelPermissionPredicateInput = z.infer<
  typeof rowLevelPermissionPredicateSchema
>;

const rowLevelPermissionPredicateGroupFields = {
  id: z
    .uuid()
    .optional()
    .describe('Id of an existing group to update. Omit to create a new one.'),
  logicalOperator: z
    .enum(RowLevelPermissionPredicateGroupLogicalOperator)
    .describe('How the predicates and groups inside this group are combined'),
  position: z
    .number()
    .nullable()
    .optional()
    .describe('Position of this group within its rule or parent group'),
  predicates: z.array(rowLevelPermissionPredicateSchema).optional(),
};

// Spelled out to a fixed depth: some MCP clients reject the $ref a recursive schema produces
const nestedGroupsSchema = <TGroupSchema extends z.ZodType>(
  groupSchema: TGroupSchema,
) => z.array(groupSchema).optional().describe('Nested groups');

const rowLevelPermissionPredicateGroupSchema = z.object({
  ...rowLevelPermissionPredicateGroupFields,
  predicateGroups: nestedGroupsSchema(
    z.object({
      ...rowLevelPermissionPredicateGroupFields,
      predicateGroups: nestedGroupsSchema(
        z.object(rowLevelPermissionPredicateGroupFields),
      ),
    }),
  ),
});

const operationSchema = (description: string) =>
  z.boolean().optional().describe(description);

const rowLevelPermissionRuleSchema = z.object({
  id: z
    .uuid()
    .optional()
    .describe('Id of an existing rule to update. Omit to create a new one.'),
  canReadRecords: operationSchema(
    'Whether members with this role can read the records the rule matches',
  ),
  canCreateRecords: operationSchema(
    'Whether members with this role can create records the rule matches. Defaults to canUpdateRecords.',
  ),
  canUpdateRecords: operationSchema(
    'Whether members with this role can update the records the rule matches',
  ),
  canSoftDeleteRecords: operationSchema(
    'Whether members with this role can soft delete the records the rule matches',
  ),
  canDestroyRecords: operationSchema(
    'Whether members with this role can permanently delete the records the rule matches',
  ),
  predicates: z
    .array(rowLevelPermissionPredicateSchema)
    .optional()
    .describe('Predicates of the rule, combined with AND'),
  predicateGroups: z
    .array(rowLevelPermissionPredicateGroupSchema)
    .optional()
    .describe('Groups of predicates, to combine conditions with AND or OR'),
});

const upsertRowLevelPermissionRulesInputSchema = z.object({
  roleId: z.uuid().describe('Id of the role the rules apply to'),
  objectName: z
    .string()
    .optional()
    .describe('Object the rules restrict, singular or plural (e.g. "company")'),
  objectMetadataId: z
    .uuid()
    .optional()
    .describe('Id of the object, instead of objectName'),
  rules: z
    .array(rowLevelPermissionRuleSchema)
    .describe(
      'The complete list of rules to keep for this role and object. A record is open for an operation when any rule matching it grants that operation. Existing rules omitted from the list are deleted; pass an empty array to remove all rules.',
    ),
});

@DefineTool({
  name: 'upsert_row_level_permission_rules',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_WRITE_ACCESS_POLICY,
  description: `Set row-level permission rules restricting which records members with a role can see on a given object (enterprise feature).

Example, "members with this role only see records where the owner field matches the current user": pass one predicate with fieldName "owner", operand IS and workspaceMemberFieldName "id" (resolved to the current user at query time).
The same works between relations: for "only records in my region", pass fieldName = a many-to-one relation on the object and workspaceMemberFieldName = a many-to-one relation on workspaceMember pointing at the same object, with operand IS.
To reach records through the current user's own related records ("opportunities of the teams I am on"), set workspaceMemberRelationFieldName to a one-to-many relation of workspaceMember and workspaceMemberFieldName to a field of those related records. To compare a field of the records related to the target record instead, set relationFieldName.
Each rule has its own operations (canReadRecords, canUpdateRecords, ...) and its own conditions. Combine conditions with predicateGroups (AND / OR) nested in the rule.
To hide or lock fields only on the records a rule matches, use upsert_field_permissions with that rule's top-level predicate group id.
Read the current rules with list_roles (includeRowLevelPermissionRules), which returns them in this same shape. Record access is recomputed in the background after a change: list_roles reports the progress, and check_record_access shows the result for one member.
An object-level permission granting all records on this object wins over the rules, so turn it off for the operations the rules should restrict.
IMPORTANT: this replaces the full rule set for the role + object. Rules, groups or predicates omitted are deleted; an empty rules list clears them all. System-managed roles (like Admin) cannot be changed.`,
})
export class UpsertRowLevelPermissionRulesTool extends BaseTool<
  typeof upsertRowLevelPermissionRulesInputSchema
> {
  readonly inputSchema = upsertRowLevelPermissionRulesInputSchema;

  constructor(
    private readonly rowLevelPermissionPredicateService: RowLevelPermissionPredicateService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof upsertRowLevelPermissionRulesInputSchema
  >): Promise<ToolOutput> {
    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);

    const objectMetadataId = resolveObjectMetadataReferenceOrThrow({
      objectMetadataId: input.objectMetadataId,
      objectName: input.objectName,
      flatObjectMetadataMaps,
    });
    const workspaceMemberObjectMetadataId =
      resolveObjectMetadataReferenceOrThrow({
        objectName: 'workspaceMember',
        flatObjectMetadataMaps,
      });

    const resolveFieldReference = ({
      fieldMetadataId,
      fieldName,
      fieldObjectMetadataId,
      argumentName,
    }: {
      fieldMetadataId?: string | null;
      fieldName?: string | null;
      fieldObjectMetadataId: string;
      argumentName: string;
    }) =>
      resolveFieldMetadataReferenceOrThrow({
        fieldMetadataId,
        fieldName,
        objectMetadataId: fieldObjectMetadataId,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
        argumentName,
      });

    const resolveOptionalFieldReference = (
      args: Parameters<typeof resolveFieldReference>[0],
    ) =>
      isNonEmptyString(args.fieldName) && !isDefined(args.fieldMetadataId)
        ? resolveFieldReference(args)
        : args.fieldMetadataId;

    const getRelationTargetObjectMetadataId = ({
      relationFieldMetadataId,
      fallbackObjectMetadataId,
    }: {
      relationFieldMetadataId: string | null | undefined;
      fallbackObjectMetadataId: string;
    }) =>
      (isDefined(relationFieldMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relationFieldMetadataId,
            flatEntityMaps: flatFieldMetadataMapsOrm,
          })?.relationTargetObjectMetadataId
        : undefined) ?? fallbackObjectMetadataId;

    const resolvePredicate = ({
      fieldName,
      fieldMetadataId,
      relationFieldName,
      relationFieldMetadataId,
      workspaceMemberFieldName,
      workspaceMemberFieldMetadataId,
      workspaceMemberRelationFieldName,
      workspaceMemberRelationFieldMetadataId,
      workspaceMemberRelationFilterFieldName,
      workspaceMemberRelationFilterFieldMetadataId,
      ...predicate
    }: RowLevelPermissionPredicateInput) => {
      const resolvedRelationFieldMetadataId = resolveOptionalFieldReference({
        fieldMetadataId: relationFieldMetadataId,
        fieldName: relationFieldName,
        fieldObjectMetadataId: objectMetadataId,
        argumentName: 'relationFieldName',
      });

      const resolvedWorkspaceMemberRelationFieldMetadataId =
        resolveOptionalFieldReference({
          fieldMetadataId: workspaceMemberRelationFieldMetadataId,
          fieldName: workspaceMemberRelationFieldName,
          fieldObjectMetadataId: workspaceMemberObjectMetadataId,
          argumentName: 'workspaceMemberRelationFieldName',
        });

      const workspaceMemberRelatedObjectMetadataId =
        getRelationTargetObjectMetadataId({
          relationFieldMetadataId:
            resolvedWorkspaceMemberRelationFieldMetadataId,
          fallbackObjectMetadataId: workspaceMemberObjectMetadataId,
        });

      return {
        ...predicate,
        fieldMetadataId: resolveFieldReference({
          fieldMetadataId,
          fieldName,
          fieldObjectMetadataId: getRelationTargetObjectMetadataId({
            relationFieldMetadataId: resolvedRelationFieldMetadataId,
            fallbackObjectMetadataId: objectMetadataId,
          }),
          argumentName: 'fieldName',
        }),
        relationFieldMetadataId: resolvedRelationFieldMetadataId,
        workspaceMemberFieldMetadataId: resolveOptionalFieldReference({
          fieldMetadataId: workspaceMemberFieldMetadataId,
          fieldName: workspaceMemberFieldName,
          fieldObjectMetadataId: workspaceMemberRelatedObjectMetadataId,
          argumentName: 'workspaceMemberFieldName',
        }),
        workspaceMemberRelationFieldMetadataId:
          resolvedWorkspaceMemberRelationFieldMetadataId,
        workspaceMemberRelationFilterFieldMetadataId:
          resolveOptionalFieldReference({
            fieldMetadataId: workspaceMemberRelationFilterFieldMetadataId,
            fieldName: workspaceMemberRelationFilterFieldName,
            fieldObjectMetadataId: workspaceMemberRelatedObjectMetadataId,
            argumentName: 'workspaceMemberRelationFilterFieldName',
          }),
      };
    };

    const resolveGroup = <
      TGroup extends { predicates?: RowLevelPermissionPredicateInput[] },
    >(
      group: TGroup,
    ) => ({ ...group, predicates: group.predicates?.map(resolvePredicate) });

    const { rules, predicates, predicateGroups } =
      await this.rowLevelPermissionPredicateService.upsertRowLevelPermissionRules(
        {
          workspaceId,
          input: {
            roleId: input.roleId,
            objectMetadataId,
            rules: input.rules.map((rule) => ({
              ...rule,
              predicates: rule.predicates?.map(resolvePredicate),
              predicateGroups: rule.predicateGroups?.map((predicateGroup) => ({
                ...resolveGroup(predicateGroup),
                predicateGroups: predicateGroup.predicateGroups?.map(
                  (nestedPredicateGroup) => ({
                    ...resolveGroup(nestedPredicateGroup),
                    predicateGroups:
                      nestedPredicateGroup.predicateGroups?.map(resolveGroup),
                  }),
                ),
              })),
            })),
          },
        },
      );

    return {
      success: true,
      message: `Row-level permission rules updated (${rules.length} rule${rules.length === 1 ? '' : 's'}). Record access is being recomputed in the background.`,
      result: { rules, predicates, predicateGroups },
    };
  }
}
