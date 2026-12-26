import { type RoleManifest } from 'twenty-shared/application';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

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
        universalIdentifier: 'stored-object-permission',
        objectUniversalIdentifier: 'person',
        canUpdateAllRecords: false,
        unreadableFields: ['email', 'city'],
        fieldPermissionIdentifiers: [
          {
            fieldUniversalIdentifier: 'email',
            universalIdentifier: 'stored-field-permission',
          },
        ],
      },
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [RULE],
      },
    ],
  },
};

describe('getRoleManifestToSave', () => {
  it('should send the grants without the identifiers of the stored rows', () => {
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
