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
import { FieldPermissionService } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.service';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { buildRowLevelPermissionRuleFieldPermissionInputs } from 'src/engine/metadata-modules/role/tools/utils/build-row-level-permission-rule-field-permission-inputs.util';
import { splitRowLevelPermissionRuleFieldRestrictions } from 'src/engine/metadata-modules/role/tools/utils/split-row-level-permission-rule-field-restrictions.util';
import { RowLevelPermissionPredicateService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-predicate.service';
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
    'Static value to compare the field against. Omit when using workspaceMemberFieldMetadataId or a value-less operand (IS_EMPTY, IS_IN_PAST, ...).',
  );

const rowLevelPermissionPredicateSchema = z.object({
  id: z
    .uuid()
    .optional()
    .describe(
      'Id of an existing predicate to update. Omit to create a new one.',
    ),
  fieldMetadataId: z
    .uuid()
    .describe(
      'Id of the field the predicate compares: a field of the target object, or of the related records when relationFieldMetadataId is set',
    ),
  relationFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Relation field of the target object. When set, fieldMetadataId names a field of the records related through it, and the predicate matches when any of them matches.',
    ),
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
  workspaceMemberFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Dynamic comparison: id of a field on the workspaceMember object whose value for the CURRENT user is substituted at query time. Use the workspaceMember "id" field to express "matches the current user", or a many-to-one relation field to compare against a relation on the record pointing at the same object.',
    ),
  workspaceMemberSubFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Sub-field of the workspace member field when it is a composite field',
    ),
  workspaceMemberRelationFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'One-to-many relation field of the workspaceMember object. When set, workspaceMemberFieldMetadataId names a field of the records related to the CURRENT user through it, and the predicate matches when the record field equals the value of any of them (e.g. "opportunities of the teams I belong to").',
    ),
  workspaceMemberRelationFilterFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Select, text or boolean field of the records reached through workspaceMemberRelationFieldMetadataId, used to keep only some of them. Set with workspaceMemberRelationFilterValues.',
    ),
  workspaceMemberRelationFilterValues: z
    .array(z.string())
    .nullable()
    .optional()
    .describe(
      'Values of workspaceMemberRelationFilterFieldMetadataId to keep, e.g. ["CONFIRMED"]',
    ),
  position: z
    .number()
    .nullable()
    .optional()
    .describe('Position of this predicate within its rule or group'),
});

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
  unreadableFieldMetadataIds: z
    .array(z.uuid())
    .optional()
    .describe(
      'Fields of the object hidden on the records this rule matches (read as null). Omit to keep the current ones; an empty list clears them. Required fields cannot be listed.',
    ),
  uneditableFieldMetadataIds: z
    .array(z.uuid())
    .optional()
    .describe(
      'Fields of the object locked on the records this rule matches. Omit to keep the current ones; an empty list clears them. Required fields cannot be listed.',
    ),
});

const upsertRowLevelPermissionRulesInputSchema = z.object({
  roleId: z.uuid().describe('Id of the role the rules apply to'),
  objectMetadataId: z.uuid().describe('Id of the object the rules restrict'),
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

Example, "members with this role only see records where the owner field matches the current user": pass one predicate with fieldMetadataId = the owner field on the object, operand = IS, and workspaceMemberFieldMetadataId = the "id" field of the workspaceMember object (resolved to the current user at query time). Use metadata tools to look up field ids.
The same works between relations: for "only records in my region", pass fieldMetadataId = a many-to-one relation on the object and workspaceMemberFieldMetadataId = a many-to-one relation on workspaceMember pointing at the same object, with operand IS.
To reach records through the current user's own related records ("opportunities of the teams I am on"), set workspaceMemberRelationFieldMetadataId to a one-to-many relation of workspaceMember and workspaceMemberFieldMetadataId to a field of those related records. To compare a field of the records related to the target record instead, set relationFieldMetadataId.
Each rule has its own operations (canReadRecords, canUpdateRecords, ...) and its own conditions. Combine conditions with predicateGroups (AND / OR) nested in the rule.
A rule can also hide (unreadableFieldMetadataIds) or lock (uneditableFieldMetadataIds) fields on the records it matches, e.g. "on the deals they are excluded from, members see the name only".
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
    private readonly fieldPermissionService: FieldPermissionService,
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
    const { roleId, objectMetadataId } = input;
    const { rules: rulesToUpsert, fieldRestrictions } =
      splitRowLevelPermissionRuleFieldRestrictions(input.rules);

    const { rules, predicates, predicateGroups } =
      await this.rowLevelPermissionPredicateService.upsertRowLevelPermissionRules(
        {
          workspaceId,
          input: { roleId, objectMetadataId, rules: rulesToUpsert },
        },
      );

    if (fieldRestrictions.length > 0) {
      const { flatFieldPermissionMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatFieldPermissionMaps',
        ]);

      const fieldPermissions = buildRowLevelPermissionRuleFieldPermissionInputs(
        {
          objectMetadataId,
          fieldRestrictions,
          existingFieldPermissions: Object.values(
            flatFieldPermissionMaps.byUniversalIdentifier,
          ).filter(isDefined),
        },
      );

      if (fieldPermissions.length > 0) {
        await this.fieldPermissionService.upsertFieldPermissions({
          workspaceId,
          input: { roleId, fieldPermissions },
        });
      }
    }

    return {
      success: true,
      message: `Row-level permission rules updated (${rules.length} rule${rules.length === 1 ? '' : 's'}). Record access is being recomputed in the background.`,
      result: { rules, predicates, predicateGroups },
    };
  }
}
