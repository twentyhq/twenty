import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { saveRole } from 'test/integration/metadata/suites/role/utils/save-role.util';
import { type RoleManifest } from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { PermissionsExceptionMessage } from 'src/engine/permissions/permissions.exception';

const buildRoleDocument = (universalIdentifier: string): RoleManifest => ({
  universalIdentifier,
  label: `Saved role ${universalIdentifier}`,
  canUpdateAllSettings: false,
  permissionFlagUniversalIdentifiers: [
    SystemPermissionFlag[PermissionFlagType.WORKFLOWS],
  ],
  recordsPermissions: {
    canReadAllRecords: true,
    canUpdateAllRecords: true,
    objects: [
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.company.universalIdentifier,
        canUpdateAllRecords: false,
      },
      {
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        unreadableFields: [
          STANDARD_OBJECTS.person.fields.jobTitle.universalIdentifier,
        ],
      },
    ],
  },
});

describe('saveRole', () => {
  let roleUniversalIdentifier: string;

  beforeEach(() => {
    roleUniversalIdentifier = v4();
  });

  afterEach(async () => {
    await deleteOneRole({
      expectToFail: null,
      input: { idToDelete: roleUniversalIdentifier },
    });
  });

  it('creates a role with all its permissions under the given identifier', async () => {
    const { data, errors } = await saveRole({
      expectToFail: false,
      input: buildRoleDocument(roleUniversalIdentifier),
    });

    expect(errors).toBeUndefined();
    expect(data.saveRole).toMatchObject({
      id: roleUniversalIdentifier,
      universalIdentifier: roleUniversalIdentifier,
      canReadAllObjectRecords: true,
      canUpdateAllObjectRecords: true,
      permissionFlags: [{ flag: PermissionFlagType.WORKFLOWS }],
      objectPermissions: [
        expect.objectContaining({ canUpdateObjectRecords: false }),
      ],
      fieldPermissions: [
        expect.objectContaining({
          canReadFieldValue: false,
          canUpdateFieldValue: null,
        }),
      ],
    });
  });

  it('replaces the permissions of an existing role with the document', async () => {
    await saveRole({
      expectToFail: false,
      input: buildRoleDocument(roleUniversalIdentifier),
    });

    const { data, errors } = await saveRole({
      expectToFail: false,
      input: {
        ...buildRoleDocument(roleUniversalIdentifier),
        label: 'Renamed role',
        permissionFlagUniversalIdentifiers: [],
        recordsPermissions: {
          canReadAllRecords: true,
          objects: [
            {
              objectUniversalIdentifier:
                STANDARD_OBJECTS.company.universalIdentifier,
              canReadAllRecords: false,
            },
          ],
        },
      },
    });

    expect(errors).toBeUndefined();
    expect(data.saveRole).toMatchObject({
      id: roleUniversalIdentifier,
      label: 'Renamed role',
      canUpdateAllObjectRecords: false,
      permissionFlags: [],
      objectPermissions: [
        expect.objectContaining({
          canReadObjectRecords: false,
          canUpdateObjectRecords: null,
        }),
      ],
      fieldPermissions: [],
    });
  });

  it('leaves a permission on one item out of the role, and in place when the role is saved', async () => {
    const buildDocumentWithFlags = (flags: string[]): RoleManifest => ({
      ...buildRoleDocument(roleUniversalIdentifier),
      permissionFlagUniversalIdentifiers: flags,
    });
    const workflowsFlag = SystemPermissionFlag[PermissionFlagType.WORKFLOWS];
    const findScopes = async () =>
      (
        await globalThis.testDataSource.query(
          `SELECT "scope" FROM core."rolePermissionFlag" WHERE "roleId" = $1 ORDER BY "scope"`,
          [roleUniversalIdentifier],
        )
      ).map(({ scope }: { scope: string }) => scope);

    await saveRole({
      expectToFail: false,
      input: buildDocumentWithFlags([]),
    });
    await globalThis.testDataSource.query(
      `INSERT INTO core."rolePermissionFlag"
         ("roleId", "permissionFlagId", "workspaceId", "applicationId", "universalIdentifier", "scope", "workflowId")
       SELECT role.id, flag.id, role."workspaceId", role."applicationId", gen_random_uuid(), 'ONE_ITEM', workflow.id
       FROM core."role" role
       JOIN core."permissionFlag" flag
         ON flag."workspaceId" = role."workspaceId" AND flag."universalIdentifier" = $2
       JOIN core."workflow" workflow ON workflow."workspaceId" = role."workspaceId"
       WHERE role.id = $1
       LIMIT 1`,
      [roleUniversalIdentifier, workflowsFlag],
    );

    expect(await findScopes()).toEqual(['ONE_ITEM']);

    const { data: dataWithFlag } = await saveRole({
      expectToFail: false,
      input: buildDocumentWithFlags([workflowsFlag]),
    });

    expect(dataWithFlag.saveRole.permissionFlags).toHaveLength(1);
    expect(await findScopes()).toEqual(['ALL_ITEMS', 'ONE_ITEM']);

    const { data: dataWithoutFlag } = await saveRole({
      expectToFail: false,
      input: buildDocumentWithFlags([]),
    });

    expect(dataWithoutFlag.saveRole.permissionFlags).toEqual([]);
    expect(await findScopes()).toEqual(['ONE_ITEM']);
  });

  it('keeps the identity of row level rules across saves and drops the ones removed', async () => {
    const ruleUniversalIdentifier = v4();
    const predicateGroupUniversalIdentifier = v4();
    const predicateUniversalIdentifier = v4();
    const roleDocumentWithRule: RoleManifest = {
      ...buildRoleDocument(roleUniversalIdentifier),
      recordsPermissions: {
        canReadAllRecords: true,
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadAllRecords: false,
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: ruleUniversalIdentifier,
                canReadRecords: true,
                predicateGroups: [
                  {
                    universalIdentifier: predicateGroupUniversalIdentifier,
                    logicalOperator:
                      RowLevelPermissionPredicateGroupLogicalOperator.AND,
                    predicates: [
                      {
                        universalIdentifier: predicateUniversalIdentifier,
                        fieldUniversalIdentifier:
                          STANDARD_OBJECTS.company.fields.name
                            .universalIdentifier,
                        operand: RowLevelPermissionPredicateOperand.CONTAINS,
                        value: 'Apple',
                      },
                    ],
                  },
                ],
                unreadableFields: [
                  STANDARD_OBJECTS.company.fields.linkedinLink
                    .universalIdentifier,
                ],
              },
            ],
          },
        ],
      },
    };
    const findRowLevelPermissionRows = () =>
      global.testDataSource.query(
        `SELECT "id", "universalIdentifier" FROM core."rowLevelPermissionRule" WHERE "universalIdentifier" = $1
         UNION ALL SELECT "id", "universalIdentifier" FROM core."rowLevelPermissionPredicate" WHERE "universalIdentifier" = $2
         UNION ALL SELECT "id", "universalIdentifier" FROM core."fieldPermission" WHERE "rowLevelPermissionPredicateGroupId" IN
           (SELECT "id" FROM core."rowLevelPermissionPredicateGroup" WHERE "universalIdentifier" = $3)`,
        [
          ruleUniversalIdentifier,
          predicateUniversalIdentifier,
          predicateGroupUniversalIdentifier,
        ],
      );

    await saveRole({ expectToFail: false, input: roleDocumentWithRule });

    const rowsAfterFirstSave = await findRowLevelPermissionRows();

    expect(rowsAfterFirstSave).toHaveLength(3);

    await saveRole({ expectToFail: false, input: roleDocumentWithRule });

    expect(await findRowLevelPermissionRows()).toEqual(rowsAfterFirstSave);

    await saveRole({
      expectToFail: false,
      input: buildRoleDocument(roleUniversalIdentifier),
    });

    expect(await findRowLevelPermissionRows()).toEqual([]);
  });

  it('reads back the whole document it saved, and saving that again changes nothing', async () => {
    const recordsPermissions: RoleManifest['recordsPermissions'] = {
      canReadAllRecords: true,
      canCreateAllRecords: true,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
      objects: [
        {
          objectUniversalIdentifier:
            STANDARD_OBJECTS.company.universalIdentifier,
          canReadAllRecords: false,
          uneditableFields: [
            STANDARD_OBJECTS.company.fields.name.universalIdentifier,
          ],
          rowLevelRecordsPermissions: [
            {
              universalIdentifier: v4(),
              canReadRecords: true,
              canCreateRecords: false,
              canUpdateRecords: false,
              canSoftDeleteRecords: false,
              canDestroyRecords: false,
              predicateGroups: [
                {
                  universalIdentifier: v4(),
                  logicalOperator:
                    RowLevelPermissionPredicateGroupLogicalOperator.OR,
                  predicates: [
                    {
                      universalIdentifier: v4(),
                      fieldUniversalIdentifier:
                        STANDARD_OBJECTS.company.fields.accountOwner
                          .universalIdentifier,
                      operand: RowLevelPermissionPredicateOperand.IS,
                      workspaceMemberFieldUniversalIdentifier:
                        STANDARD_OBJECTS.workspaceMember.fields.id
                          .universalIdentifier,
                      position: 0,
                    },
                  ],
                },
              ],
              unreadableFields: [
                STANDARD_OBJECTS.company.fields.linkedinLink
                  .universalIdentifier,
              ],
            },
          ],
        },
      ],
    };

    const { data: firstSave } = await saveRole({
      expectToFail: false,
      input: {
        ...buildRoleDocument(roleUniversalIdentifier),
        recordsPermissions,
      },
      gqlFields: 'manifest',
    });

    const { manifest } = firstSave.saveRole;

    expect(manifest).toMatchObject({
      universalIdentifier: roleUniversalIdentifier,
      label: `Saved role ${roleUniversalIdentifier}`,
      canUpdateAllSettings: false,
      permissionFlagUniversalIdentifiers: [
        SystemPermissionFlag[PermissionFlagType.WORKFLOWS],
      ],
      recordsPermissions,
    });

    const { data: secondSave } = await saveRole({
      expectToFail: false,
      input: manifest,
      gqlFields: 'manifest',
    });

    expect(secondSave.saveRole).toEqual({ manifest });
  });

  it('writes nothing when one part of the document is invalid', async () => {
    await saveRole({
      expectToFail: false,
      input: buildRoleDocument(roleUniversalIdentifier),
    });

    const { errors } = await saveRole({
      expectToFail: true,
      input: {
        ...buildRoleDocument(roleUniversalIdentifier),
        label: 'Should not be saved',
        permissionFlagUniversalIdentifiers: ['unknown-permission-flag'],
      },
    });

    expect(errors).toBeDefined();

    const { data } = await saveRole({
      expectToFail: false,
      input: buildRoleDocument(roleUniversalIdentifier),
      gqlFields: 'label',
    });

    expect(data.saveRole.label).toBe(`Saved role ${roleUniversalIdentifier}`);
  });

  it('rejects write access to records that cannot be read', async () => {
    const { errors } = await saveRole({
      expectToFail: true,
      input: {
        ...buildRoleDocument(roleUniversalIdentifier),
        recordsPermissions: {
          canReadAllRecords: false,
          objects: [
            {
              objectUniversalIdentifier:
                STANDARD_OBJECTS.company.universalIdentifier,
              canUpdateAllRecords: true,
            },
          ],
        },
      },
    });

    expect(errors?.[0]?.message).toBe(
      `${PermissionsExceptionMessage.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT}: company`,
    );
  });

  it('rejects a document that is not a role', async () => {
    const { errors } = await saveRole({
      expectToFail: true,
      input: {
        universalIdentifier: roleUniversalIdentifier,
        label: 'No records permissions',
      },
    });

    expect(errors?.[0]?.message).toContain('Invalid role');
    expect(errors?.[0]?.extensions?.userFriendlyMessage).toBe(
      'The role could not be saved because it is invalid.',
    );
  });
});
