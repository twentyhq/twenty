import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';
import {
  validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow,
  validateRoleDeletionDoesNotLockOutActorOrThrow,
  validateRoleUpdateDoesNotLockOutActorOrThrow,
} from 'src/engine/metadata-modules/role/utils/validate-role-mutation-does-not-lock-out-actor.util';

const actingRoleId = 'acting-role-id';

const createFlatRole = (overrides: Partial<FlatRole>): FlatRole =>
  ({
    id: actingRoleId,
    label: 'Manager',
    isEditable: true,
    canUpdateAllSettings: true,
    rolePermissionFlagIds: [],
    ...overrides,
  }) as FlatRole;

const emptyFlagMaps: FlatRolePermissionFlagMaps = createEmptyFlatEntityMaps();

const rolesRolePermissionFlagId = 'role-permission-flag-id';

const rolesFlagMaps: FlatRolePermissionFlagMaps = {
  byUniversalIdentifier: {
    [rolesRolePermissionFlagId]: {
      id: rolesRolePermissionFlagId,
      universalIdentifier: rolesRolePermissionFlagId,
      permissionFlagId: 'permission-flag-id',
      permissionFlagUniversalIdentifier: SystemPermissionFlag.ROLES,
      roleId: actingRoleId,
      roleUniversalIdentifier: actingRoleId,
      workspaceId: 'workspace-id',
      applicationId: 'application-id',
      applicationUniversalIdentifier: 'application-universal-identifier',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  },
  universalIdentifierById: {
    [rolesRolePermissionFlagId]: rolesRolePermissionFlagId,
  },
  universalIdentifiersByApplicationId: {},
};

describe('validateRoleDeletionDoesNotLockOutActorOrThrow', () => {
  it('throws when deleting a role the actor holds', () => {
    expect(() =>
      validateRoleDeletionDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({}),
        actingRoleIds: [actingRoleId],
      }),
    ).toThrow(PermissionsException);
  });

  it('allows deleting a role the actor does not hold', () => {
    expect(() =>
      validateRoleDeletionDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({ id: 'other-role-id' }),
        actingRoleIds: [actingRoleId],
      }),
    ).not.toThrow();
  });

  it('allows deletion when no acting roles are provided (system caller)', () => {
    expect(() =>
      validateRoleDeletionDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({}),
        actingRoleIds: undefined,
      }),
    ).not.toThrow();
  });
});

describe('validateRoleUpdateDoesNotLockOutActorOrThrow', () => {
  it('throws when revoking settings access from a role the actor holds', () => {
    expect(() =>
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({}),
        canUpdateAllSettingsUpdate: false,
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: emptyFlagMaps,
      }),
    ).toThrow(PermissionsException);
  });

  it('allows the revocation when the role keeps an explicit ROLES permission flag', () => {
    expect(() =>
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({
          rolePermissionFlagIds: [rolesRolePermissionFlagId],
        }),
        canUpdateAllSettingsUpdate: false,
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows revoking settings access on a role the actor does not hold', () => {
    expect(() =>
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({ id: 'other-role-id' }),
        canUpdateAllSettingsUpdate: false,
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: emptyFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows updates that do not touch settings access', () => {
    expect(() =>
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({}),
        canUpdateAllSettingsUpdate: undefined,
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: emptyFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows the update when no acting roles are provided (system caller)', () => {
    expect(() =>
      validateRoleUpdateDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({}),
        canUpdateAllSettingsUpdate: false,
        actingRoleIds: undefined,
        flatRolePermissionFlagMaps: emptyFlagMaps,
      }),
    ).not.toThrow();
  });
});

describe('validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow', () => {
  const roleManagerRole = createFlatRole({
    canUpdateAllSettings: false,
    rolePermissionFlagIds: [rolesRolePermissionFlagId],
  });

  it('throws when removing the ROLES flag from a role the actor holds without settings access', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: roleManagerRole,
        permissionFlagKeys: [],
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).toThrow(PermissionsException);
  });

  it('allows the upsert when the ROLES flag is kept', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: roleManagerRole,
        permissionFlagKeys: [PermissionFlagType.ROLES],
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows removing the ROLES flag when the role keeps settings access', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({
          rolePermissionFlagIds: [rolesRolePermissionFlagId],
        }),
        permissionFlagKeys: [],
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows the upsert when a role the actor holds never had the ROLES flag', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: createFlatRole({ canUpdateAllSettings: false }),
        permissionFlagKeys: [],
        actingRoleIds: [actingRoleId],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows removing the ROLES flag from a role the actor does not hold', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: roleManagerRole,
        permissionFlagKeys: [],
        actingRoleIds: ['other-role-id'],
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });

  it('allows the upsert when no acting roles are provided (system caller)', () => {
    expect(() =>
      validatePermissionFlagsUpsertDoesNotLockOutActorOrThrow({
        flatRole: roleManagerRole,
        permissionFlagKeys: [],
        actingRoleIds: undefined,
        flatRolePermissionFlagMaps: rolesFlagMaps,
      }),
    ).not.toThrow();
  });
});
