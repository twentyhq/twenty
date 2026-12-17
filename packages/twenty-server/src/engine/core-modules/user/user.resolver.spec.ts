import { Test } from '@nestjs/testing';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { WorkspaceMemberTranspiler } from 'src/engine/core-modules/user/services/workspace-member-transpiler.service';
import { type UserEntity } from 'src/engine/core-modules/user/user.entity';
import { UserResolver } from 'src/engine/core-modules/user/user.resolver';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import {
  type ORMWorkspaceContext,
  withWorkspaceContext,
} from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

describe('Current user workspace member', () => {
  const workspace = { id: 'workspace' } as WorkspaceEntity;
  const currentUserWorkspace = {
    id: 'membership',
    workspaceId: workspace.id,
    userId: 'user',
    objectRecordsPermissions: [
      { objectMetadataId: 'member-object', canReadSomeRecords: true },
    ],
  } as UserWorkspaceEntity;
  const user = { id: 'user', currentUserWorkspace } as UserEntity;
  const authContext = {
    type: 'user',
    user: { id: user.id },
    workspace: {
      id: workspace.id,
      activationStatus: WorkspaceActivationStatus.ACTIVE,
    },
    userWorkspaceId: 'membership',
    workspaceMemberId: 'member',
    workspaceMember: { id: 'member', userId: user.id, jobTitle: 'restricted' },
  } as UserWorkspaceAuthContext;

  let resolver: UserResolver;
  const findOne = jest.fn();

  beforeEach(() => {
    findOne.mockReset();
  });

  beforeAll(async () => {
    const objectIdByNameSingular: Record<string, string> = {
      workspaceMember: 'member-object',
    };
    const repository = {
      findReadableColumnsSelect: async () => ({
        id: true,
        region: true,
        teamId: true,
      }),
      findOne,
    };
    const module = await Test.createTestingModule({ providers: [UserResolver] })
      .useMocker((token) => {
        if (token === WorkspaceOrmManager) {
          return {
            executeInWorkspaceContext: (
              run: () => Promise<unknown>,
              context: UserWorkspaceAuthContext,
            ) => {
              expect(context).toBe(authContext);

              return withWorkspaceContext(
                { objectIdByNameSingular } as ORMWorkspaceContext,
                run,
              );
            },
            getRepository: () => repository,
          };
        }
        if (token === RolePermissionsService) {
          return {
            findRolesByUserWorkspaceIds: async () =>
              new Map([['membership', []]]),
          };
        }
        if (token === WorkspaceMemberTranspiler) {
          return { toWorkspaceMemberDto: () => ({ id: 'member' }) };
        }
        return {};
      })
      .compile();

    resolver = module.get(UserResolver);
  });

  it('resolves the profile and readable fields with one member lookup', async () => {
    const record = { id: 'member', region: 'west', teamId: 'team' };
    findOne.mockResolvedValue(record);

    const result = await withWorkspaceAuthContext(authContext, () =>
      Promise.all([
        resolver.workspaceMember(user, workspace),
        resolver.workspaceMemberRecord(user, true),
      ]),
    );

    expect(result).toEqual([{ id: 'member' }, record]);
    expect(findOne).toHaveBeenCalledTimes(1);
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 'member' },
      select: { id: true, region: true, teamId: true },
    });
  });

  it('never falls back to the session record when row access is denied', async () => {
    findOne.mockResolvedValue(null);
    await expect(
      withWorkspaceAuthContext(authContext, () =>
        resolver.workspaceMemberRecord(user, true),
      ),
    ).resolves.toBeNull();
  });

  it('keeps member fields out of suspended workspace sessions', async () => {
    const workspace = {
      ...authContext.workspace,
      activationStatus: WorkspaceActivationStatus.SUSPENDED,
    };
    await expect(
      withWorkspaceAuthContext({ ...authContext, workspace }, () =>
        resolver.workspaceMemberRecord(user, true),
      ),
    ).resolves.toBeNull();
    expect(findOne).not.toHaveBeenCalled();
  });

  it.each([
    { target: { ...user, id: 'other' }, isSession: true },
    { target: user, isSession: false },
    {
      target: {
        ...user,
        currentUserWorkspace: { ...currentUserWorkspace, workspaceId: 'other' },
      },
      isSession: true,
    },
    {
      target: {
        ...user,
        currentUserWorkspace: {
          ...currentUserWorkspace,
          objectRecordsPermissions: [],
        },
      },
      isSession: true,
    },
  ])(
    'skips the lookup for an inaccessible membership or delegated access (%#)',
    async ({ target, isSession }) => {
      await expect(
        withWorkspaceAuthContext(authContext, () =>
          resolver.workspaceMemberRecord(target, isSession),
        ),
      ).resolves.toBeNull();
      expect(findOne).not.toHaveBeenCalled();
    },
  );
});
