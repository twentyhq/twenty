import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const WORKSPACE_ID = SEED_APPLE_WORKSPACE_ID;
const COMPANY = STANDARD_OBJECTS.company;

export const ROLE_CACHE_KEYS = [
  'flatRoleMaps',
  'flatRoleTargetMaps',
  'flatObjectPermissionMaps',
  'flatFieldPermissionMaps',
  'flatRolePermissionFlagMaps',
  'flatRowLevelPermissionRuleMaps',
  'flatRowLevelPermissionPredicateGroupMaps',
  'flatRowLevelPermissionPredicateMaps',
  'rolesPermissions',
] as const;

export const query = <TRow = Record<string, unknown>>(
  sql: string,
  parameters: unknown[] = [],
): Promise<TRow[]> => globalThis.testDataSource.query(sql, parameters);

export const findRoleByUniversalIdentifier = async (
  universalIdentifier: string,
) => {
  const [role] = await query<{
    id: string;
    label: string;
    applicationId: string;
    canBeAssignedToUsers: boolean;
    canBeAssignedToApiKeys: boolean;
    canBeAssignedToAgents: boolean;
  }>(
    `SELECT id, label, "applicationId", "canBeAssignedToUsers", "canBeAssignedToApiKeys", "canBeAssignedToAgents"
     FROM core."role" WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [WORKSPACE_ID, universalIdentifier],
  );

  return role;
};

export const findMetadataId = async ({
  tableName,
  universalIdentifier,
}: {
  tableName: 'objectMetadata' | 'fieldMetadata';
  universalIdentifier: string;
}) => {
  const [row] = await query<{ id: string }>(
    `SELECT id FROM core."${tableName}" WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [WORKSPACE_ID, universalIdentifier],
  );

  return row.id;
};

export const findRoleOfUserWorkspace = async (userWorkspaceId: string) => {
  const [roleTarget] = await query<{ roleId: string }>(
    `SELECT "roleTarget"."roleId" FROM core."roleTarget" AS "roleTarget"
     JOIN core."role" AS role ON role.id = "roleTarget"."roleId"
     WHERE "roleTarget"."userWorkspaceId" = $1 AND NOT role."isSystemSideEffect"`,
    [userWorkspaceId],
  );

  return roleTarget?.roleId;
};

// What #30783 now refuses on a marketplace app role: a rule with its predicate, and a field permission
export const insertRestrictions = async ({
  roleId,
  applicationId,
}: {
  roleId: string;
  applicationId: string;
}) => {
  const companyId = await findMetadataId({
    tableName: 'objectMetadata',
    universalIdentifier: COMPANY.universalIdentifier,
  });
  const companyNameId = await findMetadataId({
    tableName: 'fieldMetadata',
    universalIdentifier: COMPANY.fields.name.universalIdentifier,
  });
  const ruleId = uuidv4();
  const groupId = uuidv4();
  const owner = [WORKSPACE_ID, applicationId, roleId, companyId];

  await query(
    `INSERT INTO core."fieldPermission" (id, "universalIdentifier", "workspaceId", "applicationId", "roleId", "objectMetadataId", "fieldMetadataId", "canUpdateFieldValue")
     VALUES ($1, $2, $3, $4, $5, $6, $7, false)`,
    [uuidv4(), uuidv4(), ...owner, companyNameId],
  );
  await query(
    `INSERT INTO core."rowLevelPermissionRule" (id, "universalIdentifier", "workspaceId", "applicationId", "roleId", "objectMetadataId", "canReadRecords", "canUpdateRecords")
     VALUES ($1, $2, $3, $4, $5, $6, true, true)`,
    [ruleId, uuidv4(), ...owner],
  );
  await query(
    `INSERT INTO core."rowLevelPermissionPredicateGroup" (id, "universalIdentifier", "workspaceId", "applicationId", "roleId", "objectMetadataId", "rowLevelPermissionRuleId", "logicalOperator")
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'AND')`,
    [groupId, uuidv4(), ...owner, ruleId],
  );
  await query(
    `INSERT INTO core."rowLevelPermissionPredicate" (id, "universalIdentifier", "workspaceId", "applicationId", "roleId", "objectMetadataId", "fieldMetadataId", operand, value, "rowLevelPermissionPredicateGroupId", "rowLevelPermissionRuleId")
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'CONTAINS', '"Acme"', $8, $9)`,
    [uuidv4(), uuidv4(), ...owner, companyNameId, groupId, ruleId],
  );
};

export const countRestrictions = async (roleId: string) => {
  const [counts] = await query<Record<string, number>>(
    `SELECT
       (SELECT count(*)::int FROM core."rowLevelPermissionRule" WHERE "roleId" = $1) AS rules,
       (SELECT count(*)::int FROM core."rowLevelPermissionPredicateGroup" WHERE "roleId" = $1) AS groups,
       (SELECT count(*)::int FROM core."rowLevelPermissionPredicate" WHERE "roleId" = $1) AS predicates,
       (SELECT count(*)::int FROM core."fieldPermission" WHERE "roleId" = $1) AS "fieldPermissions"`,
    [roleId],
  );

  return counts;
};

const ID_KEYS = new Set([
  'id',
  'roleId',
  'universalIdentifier',
  'rowLevelPermissionPredicateGroupId',
  'parentRowLevelPermissionPredicateGroupId',
  'rowLevelPermissionRuleId',
  'ruleId',
  'applicationId',
  'workspaceId',
  'createdAt',
  'updatedAt',
  'deletedAt',
]);

// Computed permissions compared across roles, whose rows have different ids
export const withoutIds = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(withoutIds);
  }

  if (isDefined(value) && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !ID_KEYS.has(key))
        .map(([key, entry]) => [key, withoutIds(entry)]),
    );
  }

  return value;
};
