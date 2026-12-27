import { type RoleManifest } from 'twenty-shared/application';

import { saveRoleInputSchema } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { applySaveRoleInputOrThrow } from 'src/engine/metadata-modules/role/tools/utils/apply-save-role-input-or-throw.util';
import { toRoleDetails } from 'src/engine/metadata-modules/role/tools/utils/to-role-details.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const EXA = {
  id: 'exa-id',
  name: 'Exa',
  universalIdentifier: '10000000-0000-4000-8000-000000000001',
};
const PDL = {
  id: 'pdl-id',
  name: 'People Data Labs',
  universalIdentifier: '10000000-0000-4000-8000-000000000002',
};

const { allFlatEntityMaps: STANDARD_FLAT_ENTITY_MAPS } =
  computeTwentyStandardApplicationAllFlatEntityMaps({
    now: '2026-12-26T00:00:00.000Z',
    workspaceId: '20000000-0000-4000-8000-000000000001',
    twentyStandardApplicationId: '20000000-0000-4000-8000-000000000002',
  });

const FLAT_ENTITY_MAPS = {
  ...STANDARD_FLAT_ENTITY_MAPS,
  flatObjectMetadataMaps: {
    ...STANDARD_FLAT_ENTITY_MAPS.flatObjectMetadataMaps,
    byUniversalIdentifier: Object.fromEntries(
      Object.entries(
        STANDARD_FLAT_ENTITY_MAPS.flatObjectMetadataMaps.byUniversalIdentifier,
      ).map(([universalIdentifier, flatObjectMetadata]) => [
        universalIdentifier,
        {
          ...flatObjectMetadata,
          fieldIds: Object.values(
            STANDARD_FLAT_ENTITY_MAPS.flatFieldMetadataMaps
              .byUniversalIdentifier,
          )
            .filter(
              (flatFieldMetadata) =>
                flatFieldMetadata?.objectMetadataUniversalIdentifier ===
                universalIdentifier,
            )
            .map((flatFieldMetadata) => flatFieldMetadata?.id),
        },
      ]),
    ),
  },
  flatApplicationMaps: {
    byId: { [EXA.id]: EXA, [PDL.id]: PDL },
    idByUniversalIdentifier: {
      [EXA.universalIdentifier]: EXA.id,
      [PDL.universalIdentifier]: PDL.id,
    },
  },
} as unknown as RoleToolFlatEntityMaps;

const NEW_ROLE: RoleManifest = {
  universalIdentifier: '30000000-0000-4000-8000-000000000001',
  label: 'Sales',
  recordsPermissions: { objects: [] },
};

const apply = ({
  input,
  roleManifest = NEW_ROLE,
}: {
  input: unknown;
  roleManifest?: RoleManifest;
}) =>
  applySaveRoleInputOrThrow({
    input: saveRoleInputSchema.parse(input),
    roleManifest,
    flatEntityMaps: FLAT_ENTITY_MAPS,
  });

const describeRole = (roleManifest: RoleManifest) =>
  toRoleDetails({
    id: roleManifest.universalIdentifier,
    isEditable: true,
    roleManifest,
    flatEntityMaps: FLAT_ENTITY_MAPS,
  });

const getError = (input: unknown): string => {
  try {
    apply({ input });
  } catch (error) {
    return (error as Error).message;
  }

  return '';
};

const FULL_ROLE = apply({
  input: {
    canReadAllRecords: true,
    objects: [
      {
        objectName: 'companies',
        canUpdateAllRecords: true,
        fields: [
          { fieldName: 'domainName', access: 'HIDDEN' },
          { fieldName: 'name', access: 'READ_ONLY' },
        ],
      },
      {
        objectName: 'opportunity',
        canReadAllRecords: false,
        rules: [
          {
            canReadRecords: true,
            canUpdateRecords: true,
            predicates: [
              {
                fieldName: 'owner',
                operand: 'IS',
                workspaceMemberFieldName: 'id',
                predicateGroupId: 'any',
              },
              {
                fieldName: 'name',
                operand: 'CONTAINS',
                value: 'Public',
                predicateGroupId: 'any',
              },
            ],
            predicateGroups: [{ id: 'any', logicalOperator: 'OR' }],
            fields: [{ fieldName: 'amount', access: 'HIDDEN' }],
          },
        ],
      },
    ],
    permissionFlags: [{ key: 'WORKFLOWS', isGranted: true }],
    applications: [{ applicationName: 'Exa', canAccessApplication: true }],
  },
});

describe('applySaveRoleInputOrThrow', () => {
  it('should describe a role in the shape it was sent', () => {
    expect(describeRole(FULL_ROLE)).toMatchObject({
      label: 'Sales',
      canReadAllRecords: true,
      objects: [
        {
          objectName: 'company',
          canCreateAllRecords: true,
          canUpdateAllRecords: true,
          fields: [
            { fieldName: 'domainName', access: 'HIDDEN' },
            { fieldName: 'name', access: 'READ_ONLY' },
          ],
        },
        {
          objectName: 'opportunity',
          canReadAllRecords: false,
          rules: [
            {
              canReadRecords: true,
              canUpdateRecords: true,
              predicates: [
                {
                  fieldName: 'owner',
                  operand: 'IS',
                  workspaceMemberFieldName: 'id',
                },
                { fieldName: 'name', operand: 'CONTAINS', value: 'Public' },
              ],
              predicateGroups: [{ logicalOperator: 'OR' }],
              fields: [{ fieldName: 'amount', access: 'HIDDEN' }],
            },
          ],
        },
      ],
      permissionFlags: [{ key: 'WORKFLOWS', isGranted: true }],
      applications: [
        {
          applicationName: 'Exa',
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        },
      ],
    });
  });

  it('should accept what it returned and keep the role the same', () => {
    const { isEditable: _isEditable, ...details } = describeRole(FULL_ROLE);
    const savedAgain = describeRole(
      apply({ input: details, roleManifest: FULL_ROLE }),
    );
    const withoutConditionIds = (role: typeof savedAgain) =>
      JSON.parse(
        JSON.stringify(role, (key, value) =>
          key === 'predicateGroupId' ? undefined : value,
        ),
        (key, value) =>
          key === 'predicateGroups'
            ? value.map(({ id: _id, ...group }: { id: string }) => group)
            : value,
      );

    expect(withoutConditionIds(savedAgain)).toEqual(
      withoutConditionIds(describeRole(FULL_ROLE)),
    );
  });

  it('should keep everything that is not sent', () => {
    const { icon, ...changed } = describeRole(
      apply({
        input: {
          icon: 'IconUser',
          objects: [
            {
              objectName: 'company',
              fields: [{ fieldName: 'domainName', access: 'FULL' }],
            },
          ],
        },
        roleManifest: FULL_ROLE,
      }),
    );
    const { objects: storedObjects, ...stored } = describeRole(FULL_ROLE);

    expect(icon).toBe('IconUser');
    expect(changed).toMatchObject(stored);
    expect(changed.objects?.[0].fields).toEqual([
      { fieldName: 'name', access: 'READ_ONLY' },
    ]);
    expect(changed.objects?.[1]).toEqual(storedObjects?.[1]);
  });

  it('should go back to the role-wide value with null', () => {
    const [company] =
      apply({
        input: {
          objects: [{ objectName: 'company', canUpdateAllRecords: null }],
        },
        roleManifest: FULL_ROLE,
      }).recordsPermissions.objects ?? [];

    expect(company.canUpdateAllRecords).toBeUndefined();
    expect(company.canCreateAllRecords).toBeUndefined();
  });

  it('should delete the rules left out of rules, and only them', () => {
    const cleared = describeRole(
      apply({
        input: { objects: [{ objectName: 'opportunity', rules: [] }] },
        roleManifest: FULL_ROLE,
      }),
    );

    expect(cleared.objects?.map(({ rules }) => rules)).toEqual([
      undefined,
      undefined,
    ]);
    expect(cleared.objects?.[1]).toMatchObject({ canReadAllRecords: false });
  });

  it('should give both sides of a relation the same access', () => {
    expect(
      describeRole(
        apply({
          input: {
            objects: [
              {
                objectName: 'person',
                fields: [{ fieldName: 'company', access: 'HIDDEN' }],
              },
            ],
          },
        }),
      ).objects,
    ).toEqual([
      {
        objectName: 'person',
        fields: [{ fieldName: 'company', access: 'HIDDEN' }],
      },
      {
        objectName: 'company',
        fields: [{ fieldName: 'people', access: 'HIDDEN' }],
      },
    ]);
  });

  it('should put every condition of a rule with fields in one group', () => {
    const [{ rowLevelRecordsPermissions }] = apply({
      input: {
        objects: [
          {
            objectName: 'opportunity',
            rules: [
              {
                canReadRecords: true,
                predicates: [
                  {
                    fieldName: 'owner',
                    operand: 'IS',
                    workspaceMemberFieldName: 'id',
                  },
                ],
                fields: [{ fieldName: 'amount', access: 'READ_ONLY' }],
              },
            ],
          },
        ],
      },
    }).recordsPermissions.objects;

    expect(rowLevelRecordsPermissions).toMatchObject([
      { predicateGroups: [{ logicalOperator: 'AND', predicates: [{}] }] },
    ]);
  });

  it('should block one app and remove the setting of another', () => {
    expect(
      describeRole(
        apply({
          input: {
            applications: [
              { applicationName: 'Exa', canAccessApplication: null },
              {
                applicationName: 'People Data Labs',
                canAccessApplication: false,
              },
            ],
          },
          roleManifest: FULL_ROLE,
        }),
      ).applications,
    ).toEqual([
      {
        applicationName: 'People Data Labs',
        canAccessApplication: false,
        canAccessAllPermissionFlags: false,
      },
    ]);
  });

  it('should list every problem at once, with where it is and how to fix it', () => {
    expect(
      getError({
        objects: [
          { objectName: 'compny' },
          {
            objectName: 'person',
            fields: [
              { fieldName: 'jobTitel', access: 'HIDDEN' },
              { fieldName: 'city', access: 'HIDDEN' },
              { fieldName: 'city', access: 'FULL' },
            ],
          },
          {
            objectName: 'opportunity',
            rules: [
              {
                id: '40000000-0000-4000-8000-000000000001',
                predicates: [
                  {
                    fieldName: 'name',
                    operand: 'CONTAINS',
                    value: 'a',
                    predicateGroupId: 'missing',
                  },
                ],
              },
            ],
          },
        ],
        permissionFlags: [{ key: 'WORKFLOW', isGranted: true }],
        applications: [{ applicationName: 'Exaa', canAccessApplication: true }],
      }),
    ).toMatchSnapshot();
  });

  it('should refuse two different accesses for the two sides of a relation', () => {
    expect(
      getError({
        objects: [
          {
            objectName: 'person',
            fields: [{ fieldName: 'company', access: 'HIDDEN' }],
          },
          {
            objectName: 'company',
            fields: [{ fieldName: 'people', access: 'FULL' }],
          },
        ],
      }),
    ).toContain('two sides of one relation');
  });
});
