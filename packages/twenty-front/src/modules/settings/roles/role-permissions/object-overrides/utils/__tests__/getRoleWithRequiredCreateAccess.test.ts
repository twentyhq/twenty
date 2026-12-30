import { type RoleManifest } from 'twenty-shared/application';

import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { getRoleWithRequiredCreateAccess } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithRequiredCreateAccess';

const COMPANY = 'company-universal-identifier';
const PERSON = 'person-universal-identifier';

const buildRole = (
  recordsPermissions: Partial<RoleManifest['recordsPermissions']>,
): RoleManifest => ({
  universalIdentifier: 'role-universal-identifier',
  label: 'Lead enricher',
  recordsPermissions: { objects: [], ...recordsPermissions },
});

const createOnlyCompanyRole = buildRole({
  objects: [
    {
      objectUniversalIdentifier: COMPANY,
      canReadAllRecords: true,
      canCreateAllRecords: true,
    },
  ],
});

const findObject = (role: RoleManifest, objectUniversalIdentifier: string) =>
  role.recordsPermissions.objects.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  );

describe('getRoleWithRequiredCreateAccess', () => {
  it('keeps a requested create when an admin only adds delete', () => {
    const role = getRoleWithObjectOperations({
      role: createOnlyCompanyRole,
      objectUniversalIdentifier: COMPANY,
      operations: ['canReadAllRecords', 'canSoftDeleteAllRecords'],
    });

    const roleToSave = getRoleWithRequiredCreateAccess({
      role,
      applicationGrantConstraints: {
        requestedRole: createOnlyCompanyRole,
        grantedRole: createOnlyCompanyRole,
      },
    });

    expect(findObject(roleToSave, COMPANY)).toMatchObject({
      canCreateAllRecords: true,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: true,
    });
  });

  it('keeps a requested create when an admin turns edit on then off', () => {
    const roleWithEdit = getRoleWithObjectOperations({
      role: createOnlyCompanyRole,
      objectUniversalIdentifier: COMPANY,
      operations: ['canReadAllRecords', 'canUpdateAllRecords'],
    });
    const roleWithoutEdit = getRoleWithObjectOperations({
      role: roleWithEdit,
      objectUniversalIdentifier: COMPANY,
      operations: ['canReadAllRecords'],
    });

    const roleToSave = getRoleWithRequiredCreateAccess({
      role: roleWithoutEdit,
      applicationGrantConstraints: {
        requestedRole: createOnlyCompanyRole,
        grantedRole: createOnlyCompanyRole,
      },
    });

    expect(findObject(roleWithoutEdit, COMPANY)?.canCreateAllRecords).toBe(
      false,
    );
    expect(findObject(roleToSave, COMPANY)).toMatchObject({
      canCreateAllRecords: true,
      canUpdateAllRecords: false,
    });
  });

  it('keeps a role-wide requested create on an override that does not edit', () => {
    const roleWideCreateRole = buildRole({
      canReadAllRecords: true,
      canCreateAllRecords: true,
      canUpdateAllRecords: false,
    });
    const role = getRoleWithObjectOperations({
      role: roleWideCreateRole,
      objectUniversalIdentifier: PERSON,
      operations: ['canReadAllRecords', 'canSoftDeleteAllRecords'],
    });

    const roleToSave = getRoleWithRequiredCreateAccess({
      role,
      applicationGrantConstraints: {
        requestedRole: roleWideCreateRole,
        grantedRole: roleWideCreateRole,
      },
    });

    expect(findObject(roleToSave, PERSON)?.canCreateAllRecords).toBe(true);
  });

  it('keeps a requested role-wide create when role-wide edit is turned off', () => {
    const requestedRole = buildRole({
      canReadAllRecords: true,
      canCreateAllRecords: true,
    });

    const roleToSave = getRoleWithRequiredCreateAccess({
      role: buildRole({
        canReadAllRecords: true,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
      }),
      applicationGrantConstraints: {
        requestedRole,
        grantedRole: buildRole({
          canReadAllRecords: true,
          canCreateAllRecords: true,
          canUpdateAllRecords: true,
        }),
      },
    });

    expect(roleToSave.recordsPermissions.canCreateAllRecords).toBe(true);
  });

  it('does not add a create that is not requested or still pending', () => {
    const readOnlyCompanyRole = buildRole({
      objects: [
        {
          objectUniversalIdentifier: COMPANY,
          canReadAllRecords: true,
          canCreateAllRecords: false,
        },
      ],
    });

    expect(
      getRoleWithRequiredCreateAccess({
        role: readOnlyCompanyRole,
        applicationGrantConstraints: {
          requestedRole: createOnlyCompanyRole,
          grantedRole: readOnlyCompanyRole,
        },
      }),
    ).toEqual(readOnlyCompanyRole);
    expect(
      getRoleWithRequiredCreateAccess({
        role: readOnlyCompanyRole,
        applicationGrantConstraints: {
          requestedRole: readOnlyCompanyRole,
          grantedRole: createOnlyCompanyRole,
        },
      }),
    ).toEqual(readOnlyCompanyRole);
  });
});
