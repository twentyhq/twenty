import { PermissionFlagType } from 'twenty-shared/constants';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { z } from 'zod';

import { ROLE_FIELD_ACCESSES } from 'src/engine/metadata-modules/role/tools/constants/role-field-accesses.constant';

const grantSchema = (description: string) =>
  z.boolean().optional().describe(description);

const overrideSchema = (operation: string) =>
  z
    .boolean()
    .nullable()
    .optional()
    .describe(
      `Whether the role can ${operation} every record of this object. null goes back to the role-wide value.`,
    );

const nameSchema = (description: string) =>
  z.string().nullable().optional().describe(description);

const fieldsSchema = z.array(
  z.strictObject({
    fieldName: z.string().describe('Field name, e.g. "jobTitle"'),
    access: z
      .enum(ROLE_FIELD_ACCESSES)
      .describe(
        'HIDDEN: cannot be read or edited. READ_ONLY: can be read, not edited. FULL: no restriction.',
      ),
  }),
);

const predicateSchema = z.strictObject({
  fieldName: z
    .string()
    .describe(
      'Field the condition tests: a field of the object, or of the related records when relationFieldName is set',
    ),
  relationFieldName: nameSchema(
    'Relation field of the object. When set, the condition matches if any record related through it matches.',
  ),
  operand: z
    .enum(RowLevelPermissionPredicateOperand)
    .describe('Comparison operator'),
  value: z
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
      'Fixed value to compare with; for a select, its option values, e.g. ["CUSTOMER"]. Leave out with workspaceMemberFieldName or an operand that takes no value (IS_EMPTY, ...).',
    ),
  subFieldName: nameSchema(
    'Part of a composite field, e.g. "firstName" of a full name',
  ),
  workspaceMemberFieldName: nameSchema(
    'Compare with the current user instead of a fixed value: a field of workspaceMember. "id" means the current user themself. A many-to-one relation compares it with a relation of the record to the same object.',
  ),
  workspaceMemberSubFieldName: nameSchema(
    'Part of the workspaceMember field when it is composite',
  ),
  workspaceMemberRelationFieldName: nameSchema(
    'One-to-many relation of workspaceMember, e.g. the teams of the current user. workspaceMemberFieldName then names a field of those related records.',
  ),
  workspaceMemberRelationFilterFieldName: nameSchema(
    'Field of those related records that keeps only some of them, with workspaceMemberRelationFilterValues',
  ),
  workspaceMemberRelationFilterValues: z
    .array(z.string())
    .nullable()
    .optional()
    .describe('Values to keep, e.g. ["CONFIRMED"]'),
  predicateGroupId: nameSchema(
    'Id of the predicateGroups entry this condition is in. Leave out for a condition that must always hold.',
  ),
});

const ruleSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('Id of the stored rule to change. Leave out for a new rule.'),
  canReadRecords: grantSchema('Can read the records that match'),
  canCreateRecords: grantSchema(
    'Can create records that match. Defaults to canUpdateRecords.',
  ),
  canUpdateRecords: grantSchema('Can update the records that match'),
  canSoftDeleteRecords: grantSchema('Can delete the records that match'),
  canDestroyRecords: grantSchema(
    'Can permanently delete the records that match',
  ),
  predicates: z
    .array(predicateSchema)
    .min(1)
    .describe(
      'Conditions a record must meet. All must hold, except inside an OR group.',
    ),
  predicateGroups: z
    .array(
      z.strictObject({
        id: z.string().describe('Any name you choose, e.g. "or-1"'),
        logicalOperator: z.enum(
          RowLevelPermissionPredicateGroupLogicalOperator,
        ),
        parentPredicateGroupId: nameSchema(
          'Id of the group this one is nested in, listed before it',
        ),
      }),
    )
    .optional()
    .describe('Groups that combine some of the conditions with AND or OR'),
  fields: fieldsSchema
    .optional()
    .describe('Fields hidden or locked on the records that match only'),
});

const objectSchema = z.strictObject({
  objectName: z
    .string()
    .describe('Object name, singular or plural, e.g. "company"'),
  canReadAllRecords: overrideSchema('read'),
  canCreateAllRecords: overrideSchema('create'),
  canUpdateAllRecords: overrideSchema('update'),
  canSoftDeleteAllRecords: overrideSchema('delete'),
  canDestroyAllRecords: overrideSchema('permanently delete'),
  fields: fieldsSchema
    .optional()
    .describe(
      'Fields to hide, lock or open on every record. Fields left out are kept. A relation field gets the same access on both sides.',
    ),
  rules: z
    .array(ruleSchema)
    .optional()
    .describe(
      'Row-level rules: give access to only the records that match (enterprise feature). A record is open when the object access or any rule opens it, so set canReadAllRecords to false for a rule to limit reading. This is the full list: stored rules left out of it are deleted, [] deletes all. Leave the property out to keep the rules.',
    ),
});

export const saveRoleInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('Role to change, from list_roles. Leave out to create a role.'),
  label: z
    .string()
    .min(1)
    .optional()
    .describe('Role name. Required to create a role.'),
  description: z.string().nullable().optional().describe('null clears it'),
  icon: z
    .string()
    .nullable()
    .optional()
    .describe('Icon identifier, e.g. "IconUser". null clears it.'),
  canReadAllRecords: grantSchema(
    'Can read the records of every object without an entry in objects',
  ),
  canCreateAllRecords: grantSchema(
    'Same for creating. Follows canUpdateAllRecords when only that one is sent.',
  ),
  canUpdateAllRecords: grantSchema('Same for updating'),
  canSoftDeleteAllRecords: grantSchema('Same for deleting'),
  canDestroyAllRecords: grantSchema('Same for permanently deleting'),
  canUpdateAllSettings: grantSchema(
    'Full access to every setting. For some settings only, use permissionFlags.',
  ),
  canAccessAllTools: grantSchema(
    'Access to every workspace tool, e.g. AI, sending email, import and export',
  ),
  canAccessAllApplications: grantSchema(
    'Can use every installed app without an entry in applications',
  ),
  canAccessAllInboxChannels: grantSchema('Access to every inbox channel'),
  canBeAssignedToUsers: grantSchema('Defaults to true on a new role'),
  canBeAssignedToAgents: grantSchema('Defaults to true on a new role'),
  canBeAssignedToApiKeys: grantSchema('Defaults to true on a new role'),
  objects: z
    .array(objectSchema)
    .optional()
    .describe(
      'Objects whose access differs from the role-wide values. Objects left out are kept as they are.',
    ),
  permissionFlags: z
    .array(
      z.strictObject({
        key: z
          .string()
          .describe(
            `Permission flag key. Standard keys: ${Object.values(PermissionFlagType).join(', ')}. Apps can add their own.`,
          ),
        isGranted: z.boolean(),
      }),
    )
    .optional()
    .describe(
      'Single settings, tools or app permissions to grant or remove. Flags left out are kept.',
    ),
  applications: z
    .array(
      z.strictObject({
        applicationName: z
          .string()
          .describe('App name, or its universal identifier'),
        canAccessApplication: z
          .boolean()
          .nullable()
          .optional()
          .describe(
            "Whether the role can use the app's functions, AI tools and agents, or connect it if it is an OAuth client such as Claude. null goes back to canAccessAllApplications.",
          ),
        canAccessAllPermissionFlags: grantSchema(
          "Whether the role has all of the app's own permissions. Defaults to true when the app is allowed; false leaves only the ones granted in permissionFlags.",
        ),
      }),
    )
    .optional()
    .describe('Apps to allow or block. Apps left out are kept.'),
});

export type SaveRoleInput = z.infer<typeof saveRoleInputSchema>;

export type SaveRoleObjectInput = NonNullable<SaveRoleInput['objects']>[number];

export type SaveRoleRuleInput = NonNullable<
  SaveRoleObjectInput['rules']
>[number];

export type SaveRoleFieldInput = NonNullable<
  SaveRoleObjectInput['fields']
>[number];

export type SaveRolePermissionFlagInput = NonNullable<
  SaveRoleInput['permissionFlags']
>[number];

export type SaveRoleApplicationInput = NonNullable<
  SaveRoleInput['applications']
>[number];
