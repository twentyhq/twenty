import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { buildPendingActivationUserAuthContext } from 'src/engine/core-modules/auth/utils/build-pending-activation-user-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/utils/is-metadata-universal-identifier-shared-with-caller.util';

const OWNER_USER_WORKSPACE_ID = 'owner-user-workspace';

const workspace = { id: 'workspace-1' } as NonNullable<
  RawAuthContext['workspace']
>;
const user = { id: 'user-1' } as NonNullable<RawAuthContext['user']>;

const buildMemberAuthContext = (userWorkspaceId: string) =>
  buildUserAuthContext({
    workspace,
    userWorkspaceId,
    user,
    workspaceMemberId: 'workspace-member-1',
    workspaceMember: { id: 'workspace-member-1' } as NonNullable<
      RawAuthContext['workspaceMember']
    >,
    userSessionVariant: 'standard',
  });

const privateEntity = {
  universalIdentifier: 'private-entity',
  isPrivate: true,
  createdByUserWorkspaceId: OWNER_USER_WORKSPACE_ID,
};

const publicEntity = {
  universalIdentifier: 'public-entity',
  isPrivate: false,
  createdByUserWorkspaceId: OWNER_USER_WORKSPACE_ID,
};

const isVisible = ({
  privatableEntity,
  authContext,
}: Pick<
  Parameters<typeof isPrivatableEntityVisibleToCaller>[0],
  'privatableEntity' | 'authContext'
>) =>
  isPrivatableEntityVisibleToCaller({
    metadataName: 'view',
    privatableEntity,
    authContext,
    metadataShareCacheDataMaps: {
      featureFlagsMap: {} as MetadataShareCacheDataMaps['featureFlagsMap'],
    },
  });

describe('isPrivatableEntityVisibleToCaller', () => {
  it('shows a public entity to every caller, including none', () => {
    expect(
      isVisible({
        privatableEntity: publicEntity,
        authContext: buildMemberAuthContext('someone-else'),
      }),
    ).toBe(true);
    expect(
      isVisible({ privatableEntity: publicEntity, authContext: undefined }),
    ).toBe(true);
  });

  it('shows a private entity to its creator only', () => {
    expect(
      isVisible({
        privatableEntity: privateEntity,
        authContext: buildMemberAuthContext(OWNER_USER_WORKSPACE_ID),
      }),
    ).toBe(true);
    expect(
      isVisible({
        privatableEntity: privateEntity,
        authContext: buildMemberAuthContext('someone-else'),
      }),
    ).toBe(false);
  });

  it('hides an ownerless private entity from every member', () => {
    expect(
      isVisible({
        privatableEntity: { ...privateEntity, createdByUserWorkspaceId: null },
        authContext: buildMemberAuthContext(OWNER_USER_WORKSPACE_ID),
      }),
    ).toBe(false);
  });

  it('hides a private entity from callers that are not workspace members', () => {
    const nonMemberAuthContexts = [
      buildApiKeyAuthContext({
        workspace,
        apiKey: { id: 'api-key-1' } as NonNullable<RawAuthContext['apiKey']>,
      }),
      buildApplicationAuthContext({
        workspace,
        application: { id: 'application-1' } as NonNullable<
          RawAuthContext['application']
        >,
      }),
      buildPendingActivationUserAuthContext({
        workspace,
        userWorkspaceId: OWNER_USER_WORKSPACE_ID,
        user,
      }),
    ];

    for (const authContext of nonMemberAuthContexts) {
      expect(
        isVisible({
          privatableEntity: privateEntity,
          authContext,
        }),
      ).toBe(false);
    }
  });

  it('shows a private entity to the system', () => {
    expect(
      isVisible({
        privatableEntity: privateEntity,
        authContext: buildSystemAuthContext({ workspace }),
      }),
    ).toBe(true);
  });
});
