import { setObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/set-object-records-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { upsertRowLevelPermissionRules } from 'test/integration/metadata/suites/row-level-permission-predicate/utils/upsert-row-level-permission-rules.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { type RowLevelPermissionRuleInput } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/inputs/upsert-row-level-permission-rules.input';
import { type RowLevelPermissionRuleService } from 'src/engine/metadata-modules/row-level-permission-predicate/services/row-level-permission-rule.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const NO_OBJECT_ACCESS = {
  canReadObjectRecords: false,
  canUpdateObjectRecords: false,
  canSoftDeleteObjectRecords: false,
  canDestroyObjectRecords: false,
};

describe('replacing row level permission rules with object permissions', () => {
  let roleId: string;
  let ruleIdsBeforeTest: string[];

  const findRuleIds = async (): Promise<string[]> => {
    const rules: { id: string }[] = await global.testDataSource.query(
      `SELECT id FROM core."rowLevelPermissionRule" WHERE "workspaceId" = $1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    return rules.map(({ id }) => id);
  };

  const countRowsOfRole = async (tableName: string): Promise<number> => {
    const [{ count }] = await global.testDataSource.query(
      `SELECT count(*)::int AS count FROM core."${tableName}" WHERE "roleId" = $1`,
      [roleId],
    );

    return count;
  };

  const createRules = async ({
    objectName,
    fieldName,
    rules,
  }: {
    objectName: string;
    fieldName: string;
    rules: (Omit<
      RowLevelPermissionRuleInput,
      'predicates' | 'predicateGroups'
    > & { isGrouped: boolean })[];
  }): Promise<string> => {
    const objectMetadataId = await findObjectMetadataIdByName(objectName);
    const [{ id: fieldMetadataId }] = await global.testDataSource.query(
      `SELECT id FROM core."fieldMetadata" WHERE "objectMetadataId" = $1 AND name = $2`,
      [objectMetadataId, fieldName],
    );

    await upsertRowLevelPermissionRules({
      expectToFail: false,
      input: {
        roleId,
        objectMetadataId,
        rules: rules.map(({ isGrouped, ...rule }) => {
          const predicates = [
            {
              id: v4(),
              fieldMetadataId,
              operand: RowLevelPermissionPredicateOperand.CONTAINS,
              value: 'Apple',
            },
          ];

          if (!isGrouped) {
            return { ...rule, predicates };
          }

          return {
            ...rule,
            predicateGroups: [
              {
                id: v4(),
                logicalOperator:
                  RowLevelPermissionPredicateGroupLogicalOperator.AND,
                predicates,
              },
            ],
          };
        }),
      },
    });

    return objectMetadataId;
  };

  const replaceRules = async (keptRuleIds = ruleIdsBeforeTest) =>
    getAppProviderByClassName<RowLevelPermissionRuleService>(
      'RowLevelPermissionRuleService',
    ).replaceRulesWithObjectPermissions({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      keptRuleIds,
    });

  const findRecordsPermissions = async (objectMetadataId: string) => {
    const { rolesPermissions } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['rolesPermissions']);

    return rolesPermissions[roleId].objects[objectMetadataId];
  };

  beforeEach(async () => {
    ruleIdsBeforeTest = await findRuleIds();

    const { data } = await createOneRole({
      input: {
        label: 'Replaced rules',
        canUpdateAllSettings: false,
        canReadAllObjectRecords: false,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
      },
    });

    roleId = data.createOneRole.id;
  });

  afterEach(async () => {
    await deleteOneRole({ input: { idToDelete: roleId } });
  });

  it('should give the role what any of its rules granted, on all records', async () => {
    const objectMetadataId = await createRules({
      objectName: 'company',
      fieldName: 'name',
      rules: [
        { id: v4(), canReadRecords: true, isGrouped: true },
        {
          id: v4(),
          canReadRecords: true,
          canUpdateRecords: true,
          isGrouped: false,
        },
      ],
    });

    await setObjectRecordsPermissions({
      roleId,
      objectPermission: { objectMetadataId, ...NO_OBJECT_ACCESS },
    });

    await replaceRules();

    const recordsPermissions = await findRecordsPermissions(objectMetadataId);

    expect(recordsPermissions).toMatchObject({
      canReadAllRecords: true,
      canUpdateAllRecords: true,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    });
    expect(recordsPermissions).not.toHaveProperty('rowLevelRecordsPermissions');
    expect(await countRowsOfRole('objectPermission')).toBe(1);
    expect(await countRowsOfRole('rowLevelPermissionRule')).toBe(0);
    expect(await countRowsOfRole('rowLevelPermissionPredicateGroup')).toBe(0);
    expect(await countRowsOfRole('rowLevelPermissionPredicate')).toBe(0);
  });

  it('should give access to a role that had no permission of its own on the object', async () => {
    const objectMetadataId = await createRules({
      objectName: 'company',
      fieldName: 'name',
      rules: [{ id: v4(), canReadRecords: true, isGrouped: true }],
    });

    await replaceRules();

    expect(await findRecordsPermissions(objectMetadataId)).toMatchObject({
      canReadAllRecords: true,
      canUpdateAllRecords: false,
    });
  });

  it('should not grant writing on an object the role cannot read', async () => {
    const objectMetadataId = await createRules({
      objectName: 'company',
      fieldName: 'name',
      rules: [
        {
          id: v4(),
          canReadRecords: false,
          canUpdateRecords: true,
          canSoftDeleteRecords: true,
          isGrouped: true,
        },
      ],
    });

    await replaceRules();

    expect(await findRecordsPermissions(objectMetadataId)).toMatchObject({
      canReadAllRecords: false,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
    });
    expect(await countRowsOfRole('rowLevelPermissionRule')).toBe(0);
  });

  it('should remove a rule on messages without opening them', async () => {
    const objectMetadataId = await createRules({
      objectName: 'message',
      fieldName: 'subject',
      rules: [{ id: v4(), canReadRecords: true, isGrouped: true }],
    });

    await replaceRules();

    expect(await countRowsOfRole('rowLevelPermissionRule')).toBe(0);
    expect(await findRecordsPermissions(objectMetadataId)).toMatchObject({
      canReadAllRecords: false,
    });
  });

  it('should leave the rules it is told to keep', async () => {
    const keptRuleId = v4();
    const objectMetadataId = await createRules({
      objectName: 'company',
      fieldName: 'name',
      rules: [{ id: keptRuleId, canReadRecords: true, isGrouped: true }],
    });

    await replaceRules([...ruleIdsBeforeTest, keptRuleId]);

    expect(await findRecordsPermissions(objectMetadataId)).toMatchObject({
      canReadAllRecords: false,
      rowLevelRecordsPermissions: [
        expect.objectContaining({ ruleId: keptRuleId }),
      ],
    });
  });

  it('should keep the rules of individual roles without being told to', async () => {
    const individualRoleRules: { id: string }[] =
      await global.testDataSource.query(
        `SELECT rule.id FROM core."rowLevelPermissionRule" rule
          JOIN core.role role ON role.id = rule."roleId"
          WHERE rule."workspaceId" = $1 AND role."isSystemSideEffect"`,
        [SEED_APPLE_WORKSPACE_ID],
      );
    const individualRoleRuleIds = individualRoleRules.map(({ id }) => id);

    await replaceRules(
      ruleIdsBeforeTest.filter((id) => !individualRoleRuleIds.includes(id)),
    );

    expect(individualRoleRuleIds.length).toBeGreaterThan(0);
    expect(await findRuleIds()).toEqual(
      expect.arrayContaining(individualRoleRuleIds),
    );
  });
});
