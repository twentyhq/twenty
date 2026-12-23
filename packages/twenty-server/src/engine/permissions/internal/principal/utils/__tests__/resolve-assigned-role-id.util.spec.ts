import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { resolveAssignedRoleId } from 'src/engine/permissions/internal/principal/utils/resolve-assigned-role-id.util';

const buildRoleTarget = (roleTarget: Partial<FlatRoleTarget>) =>
  ({ isSystemSideEffect: false, ...roleTarget }) as FlatRoleTarget;

const resolve = (authContext: object) =>
  resolveAssignedRoleId({
    authContext: {
      workspace: { workspaceCustomApplicationId: 'custom-application-id' },
      ...authContext,
    } as WorkspaceAuthContext,
    flatRoleTargetMaps: {
      ...createEmptyFlatEntityMaps(),
      byUniversalIdentifier: {
        base: buildRoleTarget({
          userWorkspaceId: 'user-workspace-id',
          roleId: 'base-access-role',
          isSystemSideEffect: true,
        }),
        member: buildRoleTarget({
          userWorkspaceId: 'user-workspace-id',
          roleId: 'member-role',
        }),
        apiKey: buildRoleTarget({
          apiKeyId: 'api-key-id',
          roleId: 'api-key-role',
        }),
        agent: buildRoleTarget({ agentId: 'agent-id', roleId: 'agent-role' }),
      },
    },
    flatRoleTargetByApplicationIdMaps: {},
  });

const OAUTH_APPLICATION = {
  id: 'oauth-client',
  requestedRoleId: 'oauth-client-role',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};

describe('resolveAssignedRoleId', () => {
  it.each([
    [
      'member-role',
      {
        type: 'user',
        userWorkspaceId: 'user-workspace-id',
        agentId: 'agent-id',
      },
    ],
    ['api-key-role', { type: 'apiKey', apiKey: { id: 'api-key-id' } }],
    [
      'agent-role',
      {
        type: 'application',
        application: OAUTH_APPLICATION,
        agentId: 'agent-id',
      },
    ],
    [
      'oauth-client-role',
      { type: 'application', application: OAUTH_APPLICATION },
    ],
    [undefined, { type: 'system' }],
  ])('resolves %s', (roleId, authContext) => {
    expect(resolve(authContext)).toBe(roleId);
  });
});
