import { fromCreateRoleInputToFlatRoleToCreate } from 'src/engine/metadata-modules/flat-role/utils/from-create-role-input-to-flat-role-to-create.util';
import { fromUpdateRoleInputToFlatRoleToUpdateOrThrow } from 'src/engine/metadata-modules/flat-role/utils/from-update-role-input-to-flat-role-to-update-or-throw.util';
import { type UpdateRolePayload } from 'src/engine/metadata-modules/role/dtos/update-role.input';
import { PermissionsException } from 'src/engine/permissions/permissions.exception';

const role = fromCreateRoleInputToFlatRoleToCreate({
  createRoleInput: { label: 'Support', canAccessAllInboxChannels: true },
  workspaceId: 'workspace',
  flatApplication: { id: 'app', universalIdentifier: 'application' },
});

const updateRole = (update: UpdateRolePayload) =>
  fromUpdateRoleInputToFlatRoleToUpdateOrThrow({
    flatRoleMaps: {
      byUniversalIdentifier: { [role.universalIdentifier]: role },
      universalIdentifierById: { [role.id]: role.universalIdentifier },
      universalIdentifiersByApplicationId: {
        [role.applicationId]: [role.universalIdentifier],
      },
    },
    updateRoleInput: { id: role.id, update },
  });

describe('fromUpdateRoleInputToFlatRoleToUpdateOrThrow', () => {
  it('keeps the existing switch on unrelated changes and accepts either spelling to revoke it', () => {
    expect(
      updateRole({ label: 'Support team' }).canAccessAllAgentChatChannels,
    ).toBe(true);

    const revoked = updateRole({ canAccessAllInboxChannels: false });

    expect(revoked.canAccessAllAgentChatChannels).toBe(false);
    expect(revoked).not.toHaveProperty('canAccessAllInboxChannels');
    expect(revoked).toEqual(
      updateRole({ canAccessAllAgentChatChannels: false }),
    );
  });

  it('rejects conflicting values instead of overriding a denial', () => {
    expect(() =>
      updateRole({
        canAccessAllAgentChatChannels: false,
        canAccessAllInboxChannels: true,
      }),
    ).toThrow(PermissionsException);
  });
});
