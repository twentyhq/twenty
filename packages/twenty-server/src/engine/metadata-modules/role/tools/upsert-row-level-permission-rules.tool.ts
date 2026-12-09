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
    .describe('Field of the target object the rule filters on (e.g. "owner")'),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe('Id of the field, instead of fieldName'),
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
      'Dynamic comparison: a field of the workspaceMember object whose value for the CURRENT user is substituted at query time. Use "id" to express "matches the current user", or a many-to-one relation field to compare against a relation on the record pointing at the same object.',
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

const rowLevelPermissionPredicateGroupSchema = z.object({
  ...rowLevelPermissionPredicateGroupFields,
  predicateGroups: z
    .array(z.object(rowLevelPermissionPredicateGroupFields))
    .optional()
    .describe('Nested groups'),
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
Each rule has its own operations (canReadRecords, canUpdateRecords, ...) and its own conditions. Combine conditions with predicateGroups (AND / OR) nested in the rule.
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

    const resolvePredicate = ({
      fieldName,
      fieldMetadataId,
      workspaceMemberFieldName,
      workspaceMemberFieldMetadataId,
      ...predicate
    }: RowLevelPermissionPredicateInput) => {
      const resolvedFieldMetadataId = resolveFieldMetadataReferenceOrThrow({
        fieldMetadataId,
        fieldName,
        objectMetadataId,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
      });

      if (
        !isDefined(workspaceMemberFieldMetadataId) &&
        !isNonEmptyString(workspaceMemberFieldName)
      ) {
        return {
          ...predicate,
          fieldMetadataId: resolvedFieldMetadataId,
          workspaceMemberFieldMetadataId,
        };
      }

      return {
        ...predicate,
        fieldMetadataId: resolvedFieldMetadataId,
        workspaceMemberFieldMetadataId: resolveFieldMetadataReferenceOrThrow({
          fieldMetadataId: workspaceMemberFieldMetadataId,
          fieldName: workspaceMemberFieldName,
          objectMetadataId: workspaceMemberObjectMetadataId,
          flatObjectMetadataMaps,
          flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
          argumentName: 'workspaceMemberFieldName',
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
                predicateGroups:
                  predicateGroup.predicateGroups?.map(resolveGroup),
              })),
            })),
          },
        },
      );

    return {
      success: true,
      message: `Row-level permission rules updated (${rules.length} rule${rules.length === 1 ? '' : 's'})`,
      result: { rules, predicates, predicateGroups },
    };
  }
}
