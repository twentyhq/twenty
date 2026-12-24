import { type DataloaderService } from 'src/engine/dataloaders/dataloader.service';
import { type RoleService } from 'src/engine/metadata-modules/role/role.service';
import { ListRolesTool } from 'src/engine/metadata-modules/role/tools/list-roles.tool';
import { type AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.mock('src/engine/dataloaders/dataloader.service', () => ({}));
jest.mock('src/engine/metadata-modules/role/role.service', () => ({}));
jest.mock(
  'src/engine/permissions/access-group-propagation-progress-read.service',
  () => ({}),
);
jest.mock(
  'src/engine/workspace-cache/services/workspace-cache.service',
  () => ({}),
);

const context = { workspaceId: 'workspace' };
const workspaceMemberId = 'c422b712-b58a-4391-9b89-626cd18da7c3';
const memberRoleId = 'effa5392-a7d8-4270-bba7-31deace0162b';
const member = { id: workspaceMemberId, name: { firstName: 'Alex' } };
const otherMember = { id: 'other', name: { firstName: 'Alex' } };

const createTool = () => {
  const loadMembers = jest.fn(async ({ roleId }: { roleId: string }) =>
    roleId === memberRoleId
      ? [
          member,
          otherMember,
          otherMember,
          { id: 'deleted', deletedAt: new Date() },
        ]
      : [otherMember],
  );
  const loaders = {
    workspaceMembersByRoleIdLoader: { load: loadMembers },
    agentsByRoleIdLoader: { load: jest.fn().mockResolvedValue([]) },
    apiKeysByRoleIdLoader: { load: jest.fn().mockResolvedValue([]) },
  };
  const roles = [
    { id: 'application', label: 'Alex', canBeAssignedToUsers: false },
    { id: 'other-role', canBeAssignedToUsers: true },
    {
      id: memberRoleId,
      label: 'Sales',
      canBeAssignedToUsers: true,
      canUpdateAllObjectRecords: false,
    },
  ];

  return new ListRolesTool(
    { getWorkspaceRoles: async () => roles } as unknown as RoleService,
    { createLoaders: () => loaders } as unknown as DataloaderService,
    { getOrRecompute: async () => ({}) } as unknown as WorkspaceCacheService,
    {} as AccessGroupPropagationProgressReadService,
  );
};

describe('ListRolesTool', () => {
  it('returns the exact member role and distinct active member count without exposing other holders', async () => {
    const tool = createTool();
    const input = tool.inputSchema.parse({
      workspaceMemberId,
      includeAssignments: true,
    });
    const output = await tool.execute({ input, context });

    expect(output).toMatchObject({
      success: true,
      result: {
        workspaceMemberId,
        roles: [
          {
            id: memberRoleId,
            label: 'Sales',
            canUpdateAllObjectRecords: false,
            workspaceMemberCount: 2,
          },
        ],
      },
    });
    expect(output.result).not.toHaveProperty('roles.0.assignments');
  });

  it.each([
    { workspaceMemberId: 'missing' },
    { workspaceMemberId: 'deleted' },
    { workspaceMemberId, roleId: 'other-role' },
    { workspaceMemberId, roleId: 'application' },
  ])('does not fall back to another role for %j', async (input) => {
    const output = await createTool().execute({ input, context });

    expect(output.success).toBe(false);
    expect(output.result).toBeUndefined();
  });

  it('still returns the requested roster when looking up a role by ID alone', async () => {
    const output = await createTool().execute({
      input: { roleId: memberRoleId, includeAssignments: true },
      context,
    });

    expect(output.result).toHaveProperty(
      'roles.0.assignments.workspaceMembers.0.id',
      workspaceMemberId,
    );
    expect(output.result).not.toHaveProperty('roles.0.workspaceMemberCount');
  });
});
