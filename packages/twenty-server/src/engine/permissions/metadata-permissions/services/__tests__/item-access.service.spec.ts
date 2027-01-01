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
const SHARED_PUBLIC_ITEM = {
  universalIdentifier: 'shared-public',
  isPrivate: false,
};
const OWNED_ITEM = {
  universalIdentifier: 'owned',
  isPrivate: true,
  createdByUserWorkspaceId: 'caller',
};
const SHARED_OWNED_ITEM = {
  universalIdentifier: 'shared-owned',
  isPrivate: true,
  createdByUserWorkspaceId: 'caller',
};
const SHARED_OWNED_PUBLIC_ITEM = {
  universalIdentifier: 'shared-owned-public',
  isPrivate: false,
  createdByUserWorkspaceId: 'caller',
};
const SHARED_ITEM = {
  universalIdentifier: 'shared',
  isPrivate: true,
  createdByUserWorkspaceId: 'someone-else',
};

const NOT_SHARED_ITEM = {
  universalIdentifier: 'not-shared',
  isPrivate: true,
  createdByUserWorkspaceId: 'someone-else',
};

const buildService = ({
  isGrantedByRole,
  isWithinLimits,
  sharedUniversalIdentifiers = [],
}: {
  isGrantedByRole: boolean;
  isWithinLimits: boolean;
  sharedUniversalIdentifiers?: string[];
}) =>
  new ItemAccessService(
    {
      findUniversalIdentifiersSharedWithCaller: jest
        .fn()
        .mockResolvedValue(new Set(sharedUniversalIdentifiers)),
    } as unknown as MetadataVisibilityService,
    {
      hasPermissionFlag: jest.fn().mockResolvedValue(isGrantedByRole),
      isPermissionFlagWithinLimits: jest.fn().mockResolvedValue(isWithinLimits),
    } as unknown as SettingPermissionsService,
  );

const findPermittedItems = async (
  access: Pick<
    Parameters<typeof buildService>[0],
    'isGrantedByRole' | 'isWithinLimits'
  >,
) => {
  const isPermittedToCaller = await buildService({
    ...access,
    sharedUniversalIdentifiers: [
      SHARED_ITEM.universalIdentifier,
      SHARED_PUBLIC_ITEM.universalIdentifier,
      SHARED_OWNED_ITEM.universalIdentifier,
      SHARED_OWNED_PUBLIC_ITEM.universalIdentifier,
    ],
  }).buildIsPermittedToCaller({
    workspaceId: WORKSPACE_ID,
    metadataName: 'workflow',
    permissionFlag: ItemPermissionFlag.WORKFLOW_UPDATE,
    authContext,
  });

  return [
    PUBLIC_ITEM,
    SHARED_PUBLIC_ITEM,
    OWNED_ITEM,
    SHARED_OWNED_ITEM,
    SHARED_OWNED_PUBLIC_ITEM,
    SHARED_ITEM,
    NOT_SHARED_ITEM,
  ].filter(isPermittedToCaller);
};

describe('ItemAccessService', () => {
  it('should permit public, owned and shared items when the role grants the flag', async () => {
    expect(
      await findPermittedItems({ isGrantedByRole: true, isWithinLimits: true }),
    ).toEqual([
      PUBLIC_ITEM,
      SHARED_PUBLIC_ITEM,
      OWNED_ITEM,
      SHARED_OWNED_ITEM,
      SHARED_OWNED_PUBLIC_ITEM,
      SHARED_ITEM,
    ]);
  });

  it('should permit private owned items and items shared by others without the role flag', async () => {
    expect(
      await findPermittedItems({
        isGrantedByRole: false,
        isWithinLimits: true,
      }),
    ).toEqual([SHARED_PUBLIC_ITEM, OWNED_ITEM, SHARED_OWNED_ITEM, SHARED_ITEM]);
  });

  it('should refuse every item outside the caller limits', async () => {
    expect(
      await findPermittedItems({
        isGrantedByRole: false,
        isWithinLimits: false,
      }),
    ).toEqual([]);
  });

  it.each([
    {
      title: 'the role grants it',
      access: { isGrantedByRole: true, isWithinLimits: true },
      expected: true,
    },
    {
      title: 'only a share grants it',
      access: {
        isGrantedByRole: false,
        isWithinLimits: true,
        sharedUniversalIdentifiers: [SHARED_ITEM.universalIdentifier],
      },
      expected: true,
    },
    {
      title: 'a share grants it outside the caller limits',
      access: {
        isGrantedByRole: false,
        isWithinLimits: false,
        sharedUniversalIdentifiers: [SHARED_ITEM.universalIdentifier],
      },
      expected: false,
    },
    {
      title: 'nothing grants it',
      access: { isGrantedByRole: false, isWithinLimits: true },
      expected: false,
    },
  ])(
    'should answer $expected for the flag on any item when $title',
    async ({ access, expected }) => {
      expect(
        await buildService(access).hasPermissionFlagOnAnyItem({
          authContext,
          permissionFlag: ItemPermissionFlag.WORKFLOW_RUN,
        }),
      ).toBe(expected);
    },
  );
});
