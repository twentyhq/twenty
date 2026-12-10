import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { computeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/compute-application-grant-role-permissions.util';
import { mergeApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/merge-application-grant-role-permissions.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';
import { unionGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/utils/union-grant-role-permissions.util';

const COMPANY = 'company';
const PERSON = 'person';
const DEAL = 'workspace-custom-deal';
const OWN_INVOICE = 'own-invoice';
const WORKFLOWS_FLAG = 'workflows-flag';

const OWN_OBJECTS = new Set([OWN_INVOICE]);

const objectPermission = (
  objectMetadataUniversalIdentifier: string,
  values: Partial<Record<ObjectPermissionColumn, boolean | null>> = {},
): GrantRolePermissions['objectPermissions'][number] => ({
  objectMetadataUniversalIdentifier,
  canReadObjectRecords: null,
  canCreateObjectRecords: null,
  canUpdateObjectRecords: null,
  canSoftDeleteObjectRecords: null,
  canDestroyObjectRecords: null,
  ...values,
});

const buildPermissions = ({
  role = {},
  objectPermissions = [],
  permissionFlagUniversalIdentifiers = [],
}: {
  role?: Partial<GrantRolePermissions['role']>;
  objectPermissions?: GrantRolePermissions['objectPermissions'];
  permissionFlagUniversalIdentifiers?: string[];
}): GrantRolePermissions => ({
  role: {
    canReadAllObjectRecords: false,
    canCreateAllObjectRecords: false,
    canUpdateAllObjectRecords: false,
    canSoftDeleteAllObjectRecords: false,
    canDestroyAllObjectRecords: false,
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    ...role,
  },
  objectPermissions,
  permissionFlagUniversalIdentifiers,
});

const canRead = (permissions: GrantRolePermissions, object: string) =>
  getEffectiveObjectPermission({
    permissions,
    objectUniversalIdentifier: object,
    objectPermissionColumn: 'canReadObjectRecords',
  });

const canUpdate = (permissions: GrantRolePermissions, object: string) =>
  getEffectiveObjectPermission({
    permissions,
    objectUniversalIdentifier: object,
    objectPermissionColumn: 'canUpdateObjectRecords',
  });

const READ_COMPANY = objectPermission(COMPANY, { canReadObjectRecords: true });
const ADMIN_READ_UPDATE_DEAL = objectPermission(DEAL, {
  canReadObjectRecords: true,
  canUpdateObjectRecords: true,
});

describe('mergeApplicationGrantRolePermissions', () => {
  it('keeps the grant as is when the request does not change', () => {
    const request = buildPermissions({ objectPermissions: [READ_COMPANY] });
    const grant = buildPermissions({
      objectPermissions: [READ_COMPANY, ADMIN_READ_UPDATE_DEAL],
    });

    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: request,
      requestedPermissions: request,
      grantPermissions: grant,
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(canRead(merged, COMPANY)).toBe(true);
    expect(canRead(merged, DEAL)).toBe(true);
    expect(canUpdate(merged, DEAL)).toBe(true);
  });

  it('removes only what the new version drops and keeps the admin object', () => {
    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: buildPermissions({
        objectPermissions: [READ_COMPANY],
      }),
      requestedPermissions: buildPermissions({}),
      grantPermissions: buildPermissions({
        objectPermissions: [READ_COMPANY, ADMIN_READ_UPDATE_DEAL],
      }),
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(canRead(merged, COMPANY)).toBe(false);
    expect(canRead(merged, DEAL)).toBe(true);
    expect(canUpdate(merged, DEAL)).toBe(true);
  });

  it('keeps an admin object when the app drops an "all objects" switch', () => {
    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
      }),
      requestedPermissions: buildPermissions({}),
      grantPermissions: buildPermissions({
        role: { canReadAllObjectRecords: true },
        objectPermissions: [ADMIN_READ_UPDATE_DEAL],
      }),
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(merged.role.canReadAllObjectRecords).toBe(false);
    expect(canRead(merged, COMPANY)).toBe(false);
    expect(canRead(merged, DEAL)).toBe(true);
  });

  it('leaves a wider request pending and follows the request on own objects', () => {
    const requested = buildPermissions({
      objectPermissions: [
        READ_COMPANY,
        objectPermission(PERSON, { canReadObjectRecords: true }),
        objectPermission(OWN_INVOICE, {
          canReadObjectRecords: true,
          canUpdateObjectRecords: true,
        }),
      ],
      permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
    });
    const grant = buildPermissions({
      objectPermissions: [READ_COMPANY, ADMIN_READ_UPDATE_DEAL],
    });

    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: buildPermissions({
        objectPermissions: [READ_COMPANY],
      }),
      requestedPermissions: requested,
      grantPermissions: grant,
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(canRead(merged, PERSON)).toBe(false);
    expect(canUpdate(merged, OWN_INVOICE)).toBe(true);
    expect(canRead(merged, DEAL)).toBe(true);
    expect(merged.permissionFlagUniversalIdentifiers).toEqual([]);

    const { pendingPermissions } = computeApplicationGrantRolePermissions({
      requestedPermissions: requested,
      grantPermissions: merged,
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(pendingPermissions?.recordsPermissions.objects).toEqual([
      expect.objectContaining({
        objectUniversalIdentifier: PERSON,
        canReadAllRecords: true,
      }),
    ]);
    expect(pendingPermissions?.permissionFlagUniversalIdentifiers).toEqual([
      WORKFLOWS_FLAG,
    ]);
  });

  it('is not pending when the admin already granted what the new version asks', () => {
    const requested = buildPermissions({
      objectPermissions: [
        READ_COMPANY,
        objectPermission(DEAL, { canReadObjectRecords: true }),
      ],
    });

    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: buildPermissions({
        objectPermissions: [READ_COMPANY],
      }),
      requestedPermissions: requested,
      grantPermissions: buildPermissions({
        objectPermissions: [READ_COMPANY, ADMIN_READ_UPDATE_DEAL],
      }),
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(
      computeApplicationGrantRolePermissions({
        requestedPermissions: requested,
        grantPermissions: merged,
        ownObjectUniversalIdentifiers: OWN_OBJECTS,
      }).pendingPermissions,
    ).toBeNull();
  });

  it('removes a permission the admin and the previous version both gave (known limit)', () => {
    const merged = mergeApplicationGrantRolePermissions({
      previousRequestedPermissions: buildPermissions({
        objectPermissions: [
          objectPermission(DEAL, { canReadObjectRecords: true }),
        ],
      }),
      requestedPermissions: buildPermissions({}),
      grantPermissions: buildPermissions({
        objectPermissions: [ADMIN_READ_UPDATE_DEAL],
      }),
      ownObjectUniversalIdentifiers: OWN_OBJECTS,
    });

    expect(canRead(merged, DEAL)).toBe(false);
    expect(canUpdate(merged, DEAL)).toBe(true);
  });
});

describe('unionGrantRolePermissions', () => {
  it('adds the request on top of the admin additions', () => {
    const union = unionGrantRolePermissions(
      buildPermissions({ objectPermissions: [ADMIN_READ_UPDATE_DEAL] }),
      buildPermissions({
        role: { canReadAllObjectRecords: true },
        permissionFlagUniversalIdentifiers: [WORKFLOWS_FLAG],
      }),
    );

    expect(union.role.canReadAllObjectRecords).toBe(true);
    expect(canUpdate(union, DEAL)).toBe(true);
    expect(canRead(union, COMPANY)).toBe(true);
    expect(union.permissionFlagUniversalIdentifiers).toEqual([WORKFLOWS_FLAG]);
  });
});
