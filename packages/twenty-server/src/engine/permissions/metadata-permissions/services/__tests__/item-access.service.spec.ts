import { ItemPermissionFlag } from 'twenty-shared/constants';

import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { type MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const WORKSPACE_ID = 'workspace-1';

const authContext = buildUserAuthContext({
  workspace: { id: WORKSPACE_ID } as NonNullable<RawAuthContext['workspace']>,
  userWorkspaceId: 'caller',
  user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
  workspaceMemberId: 'workspace-member-1',
  workspaceMember: { id: 'workspace-member-1' } as NonNullable<
    RawAuthContext['workspaceMember']
  >,
  userSessionVariant: 'standard',
});

const PUBLIC_ITEM = { universalIdentifier: 'public', isPrivate: false };
const OWNED_ITEM = {
  universalIdentifier: 'owned',
  isPrivate: true,
  createdByUserWorkspaceId: 'caller',
};
const SHARED_ITEM = {
  universalIdentifier: 'shared',
  isPrivate: true,
  createdByUserWorkspaceId: 'someone-else',
};

const buildService = ({ hasPermissionFlag }: { hasPermissionFlag: boolean }) =>
  new ItemAccessService(
    {
      buildIsVisibleToCaller: jest.fn().mockResolvedValue(() => true),
    } as unknown as MetadataVisibilityService,
    {
      hasPermissionFlag: jest.fn().mockResolvedValue(hasPermissionFlag),
    } as unknown as SettingPermissionsService,
  );

describe('ItemAccessService', () => {
  it('should refuse every item when the role lacks the permission flag', async () => {
    const isPermittedToCaller = await buildService({
      hasPermissionFlag: false,
    }).buildIsPermittedToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'workflow',
      permissionFlag: ItemPermissionFlag.WORKFLOW_RUN,
      authContext,
    });

    expect(
      [PUBLIC_ITEM, OWNED_ITEM, SHARED_ITEM].map(isPermittedToCaller),
    ).toEqual([false, false, false]);
  });

  it('should let a share carry a shareable permission flag', async () => {
    const isPermittedToCaller = await buildService({
      hasPermissionFlag: true,
    }).buildIsPermittedToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'workflow',
      permissionFlag: ItemPermissionFlag.WORKFLOW_UPDATE,
      authContext,
    });

    expect(isPermittedToCaller(SHARED_ITEM)).toBe(true);
  });

  it('should not let a share carry deletion', async () => {
    const isPermittedToCaller = await buildService({
      hasPermissionFlag: true,
    }).buildIsPermittedToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'workflow',
      permissionFlag: ItemPermissionFlag.WORKFLOW_DELETE,
      authContext,
    });

    expect(
      [PUBLIC_ITEM, OWNED_ITEM, SHARED_ITEM].map(isPermittedToCaller),
    ).toEqual([true, true, false]);
  });
});
