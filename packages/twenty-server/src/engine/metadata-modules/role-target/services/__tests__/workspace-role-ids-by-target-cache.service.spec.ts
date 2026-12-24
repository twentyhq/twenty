import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { WorkspaceRoleIdsByTargetCacheService } from 'src/engine/metadata-modules/role-target/services/workspace-role-ids-by-target-cache.service';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

const buildFlatRoleTarget = (
  overrides: Partial<FlatRoleTarget>,
): FlatRoleTarget => ({
  id: 'role-target-id',
  universalIdentifier: 'role-target-universal-identifier',
  workspaceId: 'workspace-id',
  applicationId: 'custom-application-id',
  applicationUniversalIdentifier: 'custom-application-universal-identifier',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  isSystemSideEffect: false,
  roleId: 'role-id',
  roleUniversalIdentifier: 'role-universal-identifier',
  agentId: null,
  agentUniversalIdentifier: null,
  userWorkspaceId: null,
  apiKeyId: null,
  webhookId: null,
  workflowId: null,
  webhookUniversalIdentifier: null,
  workflowUniversalIdentifier: null,
  targetApplicationId: null,
  targetApplicationUniversalIdentifier: null,
  ...overrides,
});

const buildFlatRoleTargetMaps = (
  flatRoleTargets: FlatRoleTarget[],
): WorkspaceCacheDataMap['flatRoleTargetMaps'] => ({
  byUniversalIdentifier: Object.fromEntries(
    flatRoleTargets.map((flatRoleTarget) => [
      flatRoleTarget.universalIdentifier,
      flatRoleTarget,
    ]),
  ),
  universalIdentifierById: Object.fromEntries(
    flatRoleTargets.map((flatRoleTarget) => [
      flatRoleTarget.id,
      flatRoleTarget.universalIdentifier,
    ]),
  ),
  universalIdentifiersByApplicationId: {},
});

describe('WorkspaceRoleIdsByTargetCacheService', () => {
  const service = new WorkspaceRoleIdsByTargetCacheService();

  it('indexes the roles of each kind of target', () => {
    expect(
      service.getFromSource(
        buildFlatRoleTargetMaps([
          buildFlatRoleTarget({
            universalIdentifier: 'agent-role-target',
            agentId: 'agent-id',
            roleId: 'agent-role-id',
          }),
          buildFlatRoleTarget({
            universalIdentifier: 'application-role-target',
            targetApplicationId: 'application-id',
            roleId: 'application-role-id',
          }),
        ]),
      ),
    ).toEqual({
      ...createEmptyRoleIdsByTarget(),
      agentId: { 'agent-id': ['agent-role-id'] },
      targetApplicationId: { 'application-id': ['application-role-id'] },
    });
  });

  it('keeps every role of a member, system ones included', () => {
    const { userWorkspaceId } = service.getFromSource(
      buildFlatRoleTargetMaps([
        buildFlatRoleTarget({
          universalIdentifier: 'assigned-role-target',
          userWorkspaceId: 'user-workspace-id',
          roleId: 'assigned-role-id',
        }),
        buildFlatRoleTarget({
          universalIdentifier: 'base-access-role-target',
          userWorkspaceId: 'user-workspace-id',
          roleId: 'base-access-role-id',
          isSystemSideEffect: true,
        }),
      ]),
    );

    expect(userWorkspaceId).toEqual({
      'user-workspace-id': ['assigned-role-id', 'base-access-role-id'],
    });
  });

  it('never gives a webhook the role of a member with the same id', () => {
    const { webhookId } = service.getFromSource(
      buildFlatRoleTargetMaps([
        buildFlatRoleTarget({
          userWorkspaceId: 'shared-id',
          roleId: 'member-role-id',
        }),
      ]),
    );

    expect(webhookId['shared-id']).toBeUndefined();
  });
});
