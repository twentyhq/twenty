import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { WorkspaceSharedItemUniversalIdentifiersByRoleIdCacheService } from 'src/engine/metadata-modules/flat-role-permission-flag/services/workspace-shared-item-universal-identifiers-by-role-id-cache.service';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

const buildFlatRolePermissionFlagMaps = (
  flatRolePermissionFlags: Pick<
    FlatRolePermissionFlag,
    | 'universalIdentifier'
    | 'roleId'
    | 'permissionFlagUniversalIdentifier'
    | 'workflowUniversalIdentifier'
    | 'inboxChannelUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'viewUniversalIdentifier'
    | 'pageLayoutUniversalIdentifier'
  >[],
) =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      flatRolePermissionFlags.map((flatRolePermissionFlag) => [
        flatRolePermissionFlag.universalIdentifier,
        flatRolePermissionFlag,
      ]),
    ),
  }) as unknown as WorkspaceCacheDataMap['flatRolePermissionFlagMaps'];

describe('WorkspaceSharedItemUniversalIdentifiersByRoleIdCacheService', () => {
  it('should group the items of each role by flag and leave out permissions on every item', () => {
    const service =
      new WorkspaceSharedItemUniversalIdentifiersByRoleIdCacheService();

    expect(
      service['computeFromSource'](
        buildFlatRolePermissionFlagMaps([
          {
            universalIdentifier: 'on-every-item',
            roleId: 'role-1',
            permissionFlagUniversalIdentifier: 'workflow-read',
            workflowUniversalIdentifier: null,
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            viewUniversalIdentifier: null,
            pageLayoutUniversalIdentifier: null,
          },
          {
            universalIdentifier: 'on-workflow-1',
            roleId: 'role-1',
            permissionFlagUniversalIdentifier: 'workflow-read',
            workflowUniversalIdentifier: 'workflow-1',
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            viewUniversalIdentifier: null,
            pageLayoutUniversalIdentifier: null,
          },
          {
            universalIdentifier: 'on-workflow-2',
            roleId: 'role-1',
            permissionFlagUniversalIdentifier: 'workflow-read',
            workflowUniversalIdentifier: 'workflow-2',
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            viewUniversalIdentifier: null,
            pageLayoutUniversalIdentifier: null,
          },
          {
            universalIdentifier: 'on-workflow-1-for-role-2',
            roleId: 'role-2',
            permissionFlagUniversalIdentifier: 'workflow-run',
            workflowUniversalIdentifier: 'workflow-1',
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            viewUniversalIdentifier: null,
            pageLayoutUniversalIdentifier: null,
          },
          {
            universalIdentifier: 'on-agent-1',
            roleId: 'role-1',
            permissionFlagUniversalIdentifier: 'agent-read',
            workflowUniversalIdentifier: null,
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: 'agent-1',
            viewUniversalIdentifier: null,
            pageLayoutUniversalIdentifier: null,
          },
          {
            universalIdentifier: 'on-view-1',
            roleId: 'role-1',
            permissionFlagUniversalIdentifier: 'view-read',
            workflowUniversalIdentifier: null,
            inboxChannelUniversalIdentifier: null,
            agentUniversalIdentifier: null,
            viewUniversalIdentifier: 'view-1',
            pageLayoutUniversalIdentifier: null,
          },
        ]),
      ),
    ).toEqual({
      'role-1': {
        'workflow-read': ['workflow-1', 'workflow-2'],
        'agent-read': ['agent-1'],
        'view-read': ['view-1'],
      },
      'role-2': { 'workflow-run': ['workflow-1'] },
    });
  });
});
