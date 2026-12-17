import { Test } from '@nestjs/testing';

import { getOperationAST, parse, type GraphQLResolveInfo } from 'graphql';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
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
    workspaceMember: {
      id: 'member',
      userId: user.id,
      userEmail: 'me@example.com',
      jobTitle: 'restricted',
      timeZone: 'Europe/Paris',
      colorScheme: 'Dark',
      avatarUrl: 'private-path',
    },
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
        avatarUrl: true,
        region: true,
        teamId: true,
      }),
      findOne,
    };
    const module = await Test.createTestingModule({
      providers: [UserResolver, WorkspaceMemberTranspiler],
    })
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
        if (token === UserService) {
          return { loadWorkspaceMember: async () => null };
        }
        return {};
      })
      .compile();

    resolver = module.get(UserResolver);
    jest
      .spyOn(module.get(WorkspaceMemberTranspiler), 'generateSignedAvatarUrl')
      .mockResolvedValue('signed-url');
  });

  const resolveMember = ({
    target = user,
    context = authContext,
    isSession = true,
    fields = 'id timeZone colorScheme recordFields',
  } = {}) => {
    const operation = getOperationAST(parse(`{workspaceMember { ${fields} }}`));
    const info = {
      fieldNodes: operation?.selectionSet.selections,
      fragments: {},
      variableValues: {},
    } as GraphQLResolveInfo;

    return withWorkspaceAuthContext(context, () =>
      resolver.workspaceMember(target, workspace, isSession, info),
    );
  };

  it('loads readable columns once and preserves personal preferences outside the record', async () => {
    findOne.mockResolvedValue({
      id: 'member',
      region: 'west',
      teamId: 'team',
      avatarUrl: 'private-path',
    });

    const member = await resolveMember();

    expect(member).toMatchObject({
      timeZone: 'Europe/Paris',
      colorScheme: 'Dark',
    });
    expect(member?._recordFields).toEqual({
      id: 'member',
      region: 'west',
      teamId: 'team',
      avatarUrl: 'signed-url',
    });
    expect(findOne).toHaveBeenCalledTimes(1);
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 'member' },
      select: { id: true, region: true, teamId: true, avatarUrl: true },
    });
  });

  it('keeps preferences when record access is denied', async () => {
    findOne.mockResolvedValue(null);
    await expect(resolveMember()).resolves.toMatchObject({
      timeZone: 'Europe/Paris',
      colorScheme: 'Dark',
      _recordFields: null,
    });
  });

  it.each([
    { target: { ...user, id: 'other' } },
    { isSession: false },
    { fields: 'id locale' },
    {
      context: {
        ...authContext,
        workspace: {
          ...authContext.workspace,
          activationStatus: WorkspaceActivationStatus.SUSPENDED,
        },
      },
    },
    {
      target: {
        ...user,
        currentUserWorkspace: { ...currentUserWorkspace, workspaceId: 'other' },
      },
    },
    {
      target: {
        ...user,
        currentUserWorkspace: {
          ...currentUserWorkspace,
          objectRecordsPermissions: [],
        },
      },
    },
  ])(
    'skips the record read when unavailable or unrequested (%#)',
    async (options) => {
      const member = await resolveMember(options);
      expect(member?._recordFields ?? null).toBeNull();
      expect(findOne).not.toHaveBeenCalled();
    },
  );
});
