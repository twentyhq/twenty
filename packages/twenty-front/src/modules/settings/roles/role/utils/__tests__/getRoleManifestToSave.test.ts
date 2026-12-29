import { type RoleManifest } from 'twenty-shared/application';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { getRoleManifestToSave } from '@/settings/roles/role/utils/getRoleManifestToSave';

const RULE = {
  universalIdentifier: 'rule',
  canReadRecords: true,
  predicates: [
    {
      universalIdentifier: 'predicate',
      fieldUniversalIdentifier: 'name',
      operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
    },
  ],
};

const ROLE: RoleManifest = {
  universalIdentifier: 'role',
  label: 'Sales',
  recordsPermissions: {
    canReadAllRecords: true,
    objects: [
      {
        objectUniversalIdentifier: 'person',
        canUpdateAllRecords: false,
        unreadableFields: ['email', 'city'],
      },
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [RULE],
      },
    ],
  },
};

describe('getRoleManifestToSave', () => {
  it('should send the objects and their fields in a stable order', () => {
    expect(getRoleManifestToSave(ROLE).recordsPermissions.objects).toEqual([
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [RULE],
      },
      {
        objectUniversalIdentifier: 'person',
        canUpdateAllRecords: false,
        unreadableFields: ['city', 'email'],
      },
    ]);
  });

  it('should drop the null properties of conditions at any depth and keep falsy values', () => {
    const [PREDICATE] = RULE.predicates;
    const buildRole = ({
      value,
      ...properties
    }: {
      value: boolean | number;
      position?: number | null;
    }) => ({
      ...ROLE,
      recordsPermissions: {
        objects: [
          {
            objectUniversalIdentifier: 'company',
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: 'rule',
                predicateGroups: [
                  {
                    universalIdentifier: 'group',
                    logicalOperator:
                      RowLevelPermissionPredicateGroupLogicalOperator.AND,
                    ...properties,
                    predicateGroups: [
                      {
                        universalIdentifier: 'nested-group',
                        logicalOperator:
                          RowLevelPermissionPredicateGroupLogicalOperator.OR,
                        ...properties,
                        predicates: [{ ...PREDICATE, ...properties, value }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    expect(
      getRoleManifestToSave(buildRole({ position: null, value: false }))
        .recordsPermissions.objects,
    ).toStrictEqual(buildRole({ value: false }).recordsPermissions.objects);
    expect(
      getRoleManifestToSave(buildRole({ position: 0, value: 0 }))
        .recordsPermissions.objects,
    ).toStrictEqual(
      buildRole({ position: 0, value: 0 }).recordsPermissions.objects,
    );
  });

  it('should keep the access to an app the page does not know', () => {
    const applicationPermissions = [
      {
        applicationUniversalIdentifier: 'unknown-app',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      },
    ];

    expect(
      getRoleManifestToSave({ ...ROLE, applicationPermissions })
        .applicationPermissions,
    ).toEqual(applicationPermissions);
  });
});
