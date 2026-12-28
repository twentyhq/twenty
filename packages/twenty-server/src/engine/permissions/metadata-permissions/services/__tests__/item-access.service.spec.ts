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

const findPermittedItems = async ({
  permissionFlag = ItemPermissionFlag.WORKFLOW_UPDATE,
  isGrantedByRole,
  isWithinLimits,
}: {
  permissionFlag?: Parameters<
    typeof ItemAccessService.prototype.buildIsPermittedToCaller<'workflow'>
  >[0]['permissionFlag'];
  isGrantedByRole: boolean;
  isWithinLimits: boolean;
}) => {
  const service = new ItemAccessService(
    {
      buildIsVisibleToCaller: jest.fn().mockResolvedValue(() => true),
    } as unknown as MetadataVisibilityService,
    {
      hasPermissionFlag: jest.fn().mockResolvedValue(isGrantedByRole),
      isPermissionFlagWithinLimits: jest.fn().mockResolvedValue(isWithinLimits),
    } as unknown as SettingPermissionsService,
  );

  const isPermittedToCaller = await service.buildIsPermittedToCaller({
    workspaceId: WORKSPACE_ID,
    metadataName: 'workflow',
    permissionFlag,
    authContext,
  });

  return [PUBLIC_ITEM, OWNED_ITEM, SHARED_ITEM].filter(isPermittedToCaller);
};

describe('ItemAccessService', () => {
  it('should permit every item when the role grants the flag', async () => {
    expect(
      await findPermittedItems({ isGrantedByRole: true, isWithinLimits: true }),
    ).toEqual([PUBLIC_ITEM, OWNED_ITEM, SHARED_ITEM]);
  });

  it('should permit owned and shared items without the role flag', async () => {
    expect(
      await findPermittedItems({
        isGrantedByRole: false,
        isWithinLimits: true,
      }),
    ).toEqual([OWNED_ITEM, SHARED_ITEM]);
  });

  it('should refuse every item outside the caller limits', async () => {
    expect(
      await findPermittedItems({
        isGrantedByRole: false,
        isWithinLimits: false,
      }),
    ).toEqual([]);
  });

  it('should not let a share carry deletion', async () => {
    expect(
      await findPermittedItems({
        permissionFlag: ItemPermissionFlag.WORKFLOW_DELETE,
        isGrantedByRole: true,
        isWithinLimits: true,
      }),
    ).toEqual([PUBLIC_ITEM, OWNED_ITEM]);
  });
});
