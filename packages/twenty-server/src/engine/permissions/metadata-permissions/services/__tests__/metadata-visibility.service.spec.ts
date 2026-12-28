import { FeatureFlagKey, RecordShareAccessLevel } from 'twenty-shared/types';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-1';
const OWNER_USER_WORKSPACE_ID = 'owner-user-workspace';
const RECIPIENT_USER_WORKSPACE_ID = 'recipient-user-workspace';

const PRIVATE_WORKFLOW = {
  universalIdentifier: 'private-workflow',
  isPrivate: true,
  createdByUserWorkspaceId: OWNER_USER_WORKSPACE_ID,
};

const buildMemberAuthContext = (userWorkspaceId: string) =>
  buildUserAuthContext({
    workspace: { id: WORKSPACE_ID } as NonNullable<RawAuthContext['workspace']>,
    userWorkspaceId,
    user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: 'workspace-member-1',
    workspaceMember: { id: 'workspace-member-1' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
  });

const buildService = ({
  isMetadataSharingEnabled,
  accessLevel = RecordShareAccessLevel.READ_WRITE,
}: {
  isMetadataSharingEnabled: boolean;
  accessLevel?: RecordShareAccessLevel;
}) => {
  const cacheData = {
    featureFlagsMap: {
      [FeatureFlagKey.IS_METADATA_SHARING_ENABLED]: isMetadataSharingEnabled,
    },
    flatMetadataShareMaps: {
      byId: {
        'share-1': {
          id: 'share-1',
          metadataName: 'workflow',
          metadataId: 'private-workflow-id',
          metadataUniversalIdentifier: PRIVATE_WORKFLOW.universalIdentifier,
          sharedWithUserWorkspaceId: RECIPIENT_USER_WORKSPACE_ID,
          sharedWithRoleId: null,
          accessLevel,
        },
      },
      idsBySharedWithUserWorkspaceId: {
        [RECIPIENT_USER_WORKSPACE_ID]: ['share-1'],
      },
      idsBySharedWithRoleId: {},
    },
    roleIdsByTarget: createEmptyRoleIdsByTarget(),
    flatViewMaps: {
      byUniversalIdentifier: {
        'public-view': {
          id: 'public-view-id',
          universalIdentifier: 'public-view',
          isPrivate: false,
          createdByUserWorkspaceId: OWNER_USER_WORKSPACE_ID,
        },
        'private-view': {
          id: 'private-view-id',
          universalIdentifier: 'private-view',
          isPrivate: true,
          createdByUserWorkspaceId: OWNER_USER_WORKSPACE_ID,
        },
      },
    },
  };

  return new MetadataVisibilityService({
    getOrRecompute: async (
      _workspaceId: string,
      cacheKeys: (keyof typeof cacheData)[],
    ) =>
      Object.fromEntries(
        cacheKeys.map((cacheKey) => [cacheKey, cacheData[cacheKey]]),
      ),
  } as unknown as WorkspaceCacheService);
};

describe('MetadataVisibilityService', () => {
  it('shows a private item to the member it is shared with, for that type only', async () => {
    const service = buildService({ isMetadataSharingEnabled: true });
    const authContext = buildMemberAuthContext(RECIPIENT_USER_WORKSPACE_ID);

    const isWorkflowVisibleToCaller = await service.buildIsVisibleToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'workflow',
      authContext,
    });
    const isViewVisibleToCaller = await service.buildIsVisibleToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'view',
      authContext,
    });

    expect(isWorkflowVisibleToCaller(PRIVATE_WORKFLOW)).toBe(true);
    expect(isViewVisibleToCaller(PRIVATE_WORKFLOW)).toBe(false);
  });

  it.each([
    { accessLevel: RecordShareAccessLevel.READ, isEditable: false },
    { accessLevel: RecordShareAccessLevel.READ_WRITE, isEditable: true },
  ])(
    'shows a private item shared with $accessLevel access, editable: $isEditable',
    async ({ accessLevel, isEditable }) => {
      const service = buildService({
        isMetadataSharingEnabled: true,
        accessLevel,
      });
      const callerArgs = {
        workspaceId: WORKSPACE_ID,
        metadataName: 'workflow' as const,
        authContext: buildMemberAuthContext(RECIPIENT_USER_WORKSPACE_ID),
      };

      const isVisibleToCaller =
        await service.buildIsVisibleToCaller(callerArgs);
      const isEditableByCaller =
        await service.buildIsEditableByCaller(callerArgs);

      expect(isVisibleToCaller(PRIVATE_WORKFLOW)).toBe(true);
      expect(isEditableByCaller(PRIVATE_WORKFLOW)).toBe(isEditable);
    },
  );

  it('ignores shares while metadata sharing is disabled', async () => {
    const isVisibleToCaller = await buildService({
      isMetadataSharingEnabled: false,
    }).buildIsVisibleToCaller({
      workspaceId: WORKSPACE_ID,
      metadataName: 'workflow',
      authContext: buildMemberAuthContext(RECIPIENT_USER_WORKSPACE_ID),
    });

    expect(isVisibleToCaller(PRIVATE_WORKFLOW)).toBe(false);
  });

  it('reads the caller from the request by default', async () => {
    const service = buildService({ isMetadataSharingEnabled: false });
    const buildIsVisibleToCaller = () =>
      service.buildIsVisibleToCaller({
        workspaceId: WORKSPACE_ID,
        metadataName: 'workflow',
      });

    const isVisibleToOwner = await workspaceAuthContextStorage.run(
      buildMemberAuthContext(OWNER_USER_WORKSPACE_ID),
      buildIsVisibleToCaller,
    );
    const isVisibleWithoutCaller = await buildIsVisibleToCaller();

    expect(isVisibleToOwner(PRIVATE_WORKFLOW)).toBe(true);
    expect(isVisibleWithoutCaller(PRIVATE_WORKFLOW)).toBe(false);
  });

  it('finds the views the caller can see', async () => {
    const service = buildService({ isMetadataSharingEnabled: false });
    const findVisibleViewIds = async (userWorkspaceId: string) => [
      ...(
        await workspaceAuthContextStorage.run(
          buildMemberAuthContext(userWorkspaceId),
          () => service.findVisibleFlatViewById(WORKSPACE_ID),
        )
      ).keys(),
    ];

    expect(await findVisibleViewIds(OWNER_USER_WORKSPACE_ID)).toEqual([
      'public-view-id',
      'private-view-id',
    ]);
    expect(await findVisibleViewIds(RECIPIENT_USER_WORKSPACE_ID)).toEqual([
      'public-view-id',
    ]);
  });
});
