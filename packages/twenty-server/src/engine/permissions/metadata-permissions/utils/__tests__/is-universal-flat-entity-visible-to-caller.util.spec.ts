import { FeatureFlagKey, RecordShareAccessLevel } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyRoleIdsByTarget } from 'src/engine/metadata-modules/role-target/utils/create-empty-role-ids-by-target.util';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { isUniversalFlatEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-universal-flat-entity-visible-to-caller.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/utils/find-universal-identifiers-shared-with-caller.util';

const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace';
const OTHER_USER_WORKSPACE_ID = 'other-user-workspace';

const PRIVATE_VIEW_UNIVERSAL_IDENTIFIER = 'private-view';
const SHARED_VIEW_UNIVERSAL_IDENTIFIER = 'shared-view';
const PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER = 'private-workflow';
const MEMBER_ROLE_ID = 'member-role';
const METADATA_SHARE_ID = 'metadata-share-1';

const workspace = { id: 'workspace-1' } as NonNullable<
  RawAuthContext['workspace']
>;

const buildMemberAuthContext = (userWorkspaceId: string) =>
  buildUserAuthContext({
    workspace,
    userWorkspaceId,
    user: { id: 'user-1' } as NonNullable<RawAuthContext['user']>,
    workspaceMemberId: 'workspace-member-1',
    workspaceMember: { id: 'workspace-member-1' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
  });

const buildPrivatableEntity = ({
  universalIdentifier,
  isPrivate,
}: {
  universalIdentifier: string;
  isPrivate: boolean;
}) => ({
  universalIdentifier,
  isPrivate,
  createdByUserWorkspaceId: CREATOR_USER_WORKSPACE_ID,
});

const ALL_UNIVERSAL_FLAT_ENTITY_MAPS = {
  flatViewMaps: {
    byUniversalIdentifier: {
      [PRIVATE_VIEW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
        isPrivate: true,
      }),
      [SHARED_VIEW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: SHARED_VIEW_UNIVERSAL_IDENTIFIER,
        isPrivate: false,
      }),
    },
  },
  flatWorkflowMaps: {
    byUniversalIdentifier: {
      [PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER]: buildPrivatableEntity({
        universalIdentifier: PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
        isPrivate: true,
      }),
    },
  },
};

const buildMetadataShareCacheDataMaps = ({
  isMetadataSharingEnabled = true,
  sharedWithUserWorkspaceId = null,
  sharedWithRoleId = null,
}: {
  isMetadataSharingEnabled?: boolean;
  sharedWithUserWorkspaceId?: string | null;
  sharedWithRoleId?: string | null;
} = {}): MetadataShareCacheDataMaps => ({
  featureFlagsMap: {
    [FeatureFlagKey.IS_METADATA_SHARING_ENABLED]: isMetadataSharingEnabled,
  } as MetadataShareCacheDataMaps['featureFlagsMap'],
  flatMetadataShareMaps: {
    byId: {
      [METADATA_SHARE_ID]: {
        id: METADATA_SHARE_ID,
        metadataName: 'workflow',
        metadataId: 'private-workflow-id',
        metadataUniversalIdentifier: PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
        sharedWithUserWorkspaceId,
        sharedWithRoleId,
        accessLevel: RecordShareAccessLevel.READ,
      },
    },
    idsBySharedWithUserWorkspaceId: isDefined(sharedWithUserWorkspaceId)
      ? { [sharedWithUserWorkspaceId]: [METADATA_SHARE_ID] }
      : {},
    idsBySharedWithRoleId: isDefined(sharedWithRoleId)
      ? { [sharedWithRoleId]: [METADATA_SHARE_ID] }
      : {},
  },
  roleIdsByTarget: {
    ...createEmptyRoleIdsByTarget(),
    userWorkspaceId: { [OTHER_USER_WORKSPACE_ID]: [MEMBER_ROLE_ID] },
  },
});

const buildViewSortOnView = (viewUniversalIdentifier: string) => ({
  universalIdentifier: 'view-sort-1',
  viewUniversalIdentifier,
});

describe('isUniversalFlatEntityVisibleToCaller', () => {
  it('hides a child of a private view from another member', () => {
    expect(
      isUniversalFlatEntityVisibleToCaller({
        metadataName: 'viewSort',
        universalFlatEntity: buildViewSortOnView(
          PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
        ),
        allUniversalFlatEntityMaps: ALL_UNIVERSAL_FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
        metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps(),
      }),
    ).toBe(false);
  });

  it('hides a private view from another member', () => {
    expect(
      isUniversalFlatEntityVisibleToCaller({
        metadataName: 'view',
        universalFlatEntity: buildPrivatableEntity({
          universalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
          isPrivate: true,
        }),
        allUniversalFlatEntityMaps: ALL_UNIVERSAL_FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
        metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps(),
      }),
    ).toBe(false);
  });

  it('hides a child of a private view from API keys', () => {
    expect(
      isUniversalFlatEntityVisibleToCaller({
        metadataName: 'viewSort',
        universalFlatEntity: buildViewSortOnView(
          PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
        ),
        allUniversalFlatEntityMaps: ALL_UNIVERSAL_FLAT_ENTITY_MAPS,
        authContext: buildApiKeyAuthContext({
          workspace,
          apiKey: { id: 'api-key-1' } as NonNullable<RawAuthContext['apiKey']>,
        }),
        metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps(),
      }),
    ).toBe(false);
  });

  it.each([
    {
      caller: 'the creator on their private view',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildMemberAuthContext(CREATOR_USER_WORKSPACE_ID),
    },
    {
      caller: 'another member on a shared view',
      viewUniversalIdentifier: SHARED_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
    },
    {
      caller: 'another member on a view created in the same migration',
      viewUniversalIdentifier: 'view-created-in-the-same-migration',
      authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
    },
    {
      caller: 'the system',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: buildSystemAuthContext({ workspace }),
    },
    {
      caller: 'a caller that passes no auth context',
      viewUniversalIdentifier: PRIVATE_VIEW_UNIVERSAL_IDENTIFIER,
      authContext: undefined,
    },
  ])('shows $caller', ({ viewUniversalIdentifier, authContext }) => {
    expect(
      isUniversalFlatEntityVisibleToCaller({
        metadataName: 'viewSort',
        universalFlatEntity: buildViewSortOnView(viewUniversalIdentifier),
        allUniversalFlatEntityMaps: ALL_UNIVERSAL_FLAT_ENTITY_MAPS,
        authContext,
        metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps(),
      }),
    ).toBe(true);
  });

  it.each([
    {
      title: 'is not visible to a member it is not shared with',
      metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps(),
      isVisible: false,
    },
    {
      title: 'is visible to a member it is shared with',
      metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps({
        sharedWithUserWorkspaceId: OTHER_USER_WORKSPACE_ID,
      }),
      isVisible: true,
    },
    {
      title: 'is visible to a member whose role it is shared with',
      metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps({
        sharedWithRoleId: MEMBER_ROLE_ID,
      }),
      isVisible: true,
    },
    {
      title: 'is not visible to a member it is shared with when sharing is off',
      metadataShareCacheDataMaps: buildMetadataShareCacheDataMaps({
        isMetadataSharingEnabled: false,
        sharedWithUserWorkspaceId: OTHER_USER_WORKSPACE_ID,
      }),
      isVisible: false,
    },
  ])('$title', ({ metadataShareCacheDataMaps, isVisible }) => {
    expect(
      isUniversalFlatEntityVisibleToCaller({
        metadataName: 'workflowVersion',
        universalFlatEntity: {
          universalIdentifier: 'workflow-version-1',
          coreWorkflowUniversalIdentifier:
            PRIVATE_WORKFLOW_UNIVERSAL_IDENTIFIER,
        },
        allUniversalFlatEntityMaps: ALL_UNIVERSAL_FLAT_ENTITY_MAPS,
        authContext: buildMemberAuthContext(OTHER_USER_WORKSPACE_ID),
        metadataShareCacheDataMaps,
      }),
    ).toBe(isVisible);
  });
});
