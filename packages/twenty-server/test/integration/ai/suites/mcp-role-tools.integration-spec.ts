import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';
import { WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_LABEL } from 'src/engine/core-modules/application/constants/workspace-custom-application-granted-role.constant';

const ROLE_TOOL_NAMES = [
  'list_roles',
  'save_role',
  'delete_role',
  'assign_role_to_workspace_member',
  'check_record_access',
];

const ROLE_LABEL = 'MCP role tools integration role';
const RENAMED_ROLE_LABEL = `${ROLE_LABEL} renamed`;

type RoleSummary = { id: string; label: string };

type RoleDetails = RoleSummary & {
  objects?: { objectName: string; rules?: { id: string }[] }[];
};

const listRolesThroughMcp = async (): Promise<RoleSummary[]> => {
  const output = await executeToolThroughMcp<{ roles: RoleSummary[] }>({
    toolName: 'list_roles',
    toolArguments: {},
  });

  expect(output.success).toBe(true);

  return output.result?.roles ?? [];
};

describe('MCP role tools (integration)', () => {
  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();
  });

  afterAll(async () => {
    const leakedRoles = (await listRolesThroughMcp()).filter(({ label }) =>
      label.startsWith(ROLE_LABEL),
    );

    for (const { id } of leakedRoles) {
      await executeToolThroughMcp({
        toolName: 'delete_role',
        toolArguments: { id },
      });
    }
    await revokeRoleWideAccessToChannelObjects();
  });

  it('should describe the role tools to the model', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: ROLE_TOOL_NAMES },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
    expect(payload.tools).toMatchSnapshot();
  });

  // updateWorkspaceMemberRole refuses API keys, and the tool follows its access policy
  it('should not offer assign_role_to_workspace_member to an API key', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: ROLE_TOOL_NAMES },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(JSON.parse(result.content[0].text).notFound).toEqual([
      'assign_role_to_workspace_member',
    ]);
  });

  it('should point a tool that replaced part of a role to save_role', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'set_permission_flags',
      toolArguments: { roleId: 'any', permissionFlagKeys: [] },
    });

    expect(output).toMatchObject({
      success: false,
      error: expect.stringContaining('call save_role with its id'),
    });
  });

  it('should create a role, change parts of it, and delete it', async () => {
    const created = await executeToolThroughMcp<RoleDetails>({
      toolName: 'save_role',
      toolArguments: {
        label: ROLE_LABEL,
        canReadAllRecords: true,
        objects: [
          {
            objectName: 'company',
            canUpdateAllRecords: true,
            fields: [{ fieldName: 'employees', access: 'HIDDEN' }],
          },
          {
            objectName: 'opportunity',
            canReadAllRecords: false,
            rules: [
              {
                canReadRecords: true,
                predicates: [
                  {
                    fieldName: 'owner',
                    operand: 'IS',
                    workspaceMemberFieldName: 'id',
                  },
                ],
              },
            ],
          },
        ],
        permissionFlags: [{ key: 'WORKFLOWS', isGranted: true }],
      },
    });

    expect(created).toMatchObject({
      success: true,
      message: `Role "${ROLE_LABEL}" created`,
      result: {
        label: ROLE_LABEL,
        canReadAllRecords: true,
        objects: expect.arrayContaining([
          expect.objectContaining({
            objectName: 'company',
            canUpdateAllRecords: true,
            fields: [{ fieldName: 'employees', access: 'HIDDEN' }],
          }),
          expect.objectContaining({
            objectName: 'opportunity',
            canReadAllRecords: false,
            rules: [
              expect.objectContaining({
                canReadRecords: true,
                predicates: [
                  {
                    fieldName: 'owner',
                    operand: 'IS',
                    workspaceMemberFieldName: 'id',
                  },
                ],
              }),
            ],
          }),
        ]),
        permissionFlags: [{ key: 'WORKFLOWS', isGranted: true }],
      },
    });

    const roleId = created.result?.id;

    jestExpectToBeDefined(roleId);
    expect(await listRolesThroughMcp()).toContainEqual(
      expect.objectContaining({
        id: roleId,
        objectsWithOwnAccess: expect.arrayContaining([
          'company',
          'opportunity',
        ]),
        grantedPermissionFlags: ['WORKFLOWS'],
      }),
    );

    const changed = await executeToolThroughMcp<RoleDetails>({
      toolName: 'save_role',
      toolArguments: {
        id: roleId,
        label: RENAMED_ROLE_LABEL,
        objects: [
          {
            objectName: 'company',
            fields: [{ fieldName: 'employees', access: 'FULL' }],
          },
        ],
        permissionFlags: [{ key: 'ROLES', isGranted: true }],
      },
    });

    expect(changed).toMatchObject({
      success: true,
      message: `Role "${RENAMED_ROLE_LABEL}" updated`,
    });

    const read = await executeToolThroughMcp<{ roles: RoleDetails[] }>({
      toolName: 'list_roles',
      toolArguments: { roleId },
    });
    const findObject = (role: RoleDetails | undefined, name: string) =>
      role?.objects?.find(({ objectName }) => objectName === name);

    expect(read.result?.roles).toEqual([changed.result]);
    expect(findObject(changed.result, 'company')).toEqual({
      objectName: 'company',
      canCreateAllRecords: true,
      canUpdateAllRecords: true,
    });
    expect(findObject(changed.result, 'opportunity')).toEqual(
      findObject(created.result, 'opportunity'),
    );

    expect(
      await executeToolThroughMcp({
        toolName: 'delete_role',
        toolArguments: { id: roleId },
      }),
    ).toEqual({
      success: true,
      message: `Role "${RENAMED_ROLE_LABEL}" deleted`,
      result: { id: roleId, label: RENAMED_ROLE_LABEL },
    });
    expect((await listRolesThroughMcp()).map(({ id }) => id)).not.toContain(
      roleId,
    );
  });

  it('should count who holds each role, and name them for a single role', async () => {
    const overview = await executeToolThroughMcp<{
      roles: (RoleSummary & {
        assignments?: unknown;
        assignmentCounts: { workspaceMembers: number };
      })[];
    }>({
      toolName: 'list_roles',
      toolArguments: { includeAssignments: true },
    });
    const adminRole = overview.result?.roles.find(
      ({ label }) => label === 'Admin',
    );

    jestExpectToBeDefined(adminRole);
    expect(adminRole.assignments).toBeUndefined();

    const details = await executeToolThroughMcp<{
      roles: { assignments: { workspaceMembers: { name: string }[] } }[];
    }>({
      toolName: 'list_roles',
      toolArguments: { roleId: adminRole.id, includeAssignments: true },
    });
    const workspaceMembers =
      details.result?.roles[0].assignments.workspaceMembers ?? [];

    expect(workspaceMembers.map(({ name }) => name)).toContain('Jane Austen');
    expect(workspaceMembers).toHaveLength(
      adminRole.assignmentCounts.workspaceMembers,
    );
  });

  it('should save nothing and list every problem when one part is invalid', async () => {
    const refused = await executeToolThroughMcp({
      toolName: 'save_role',
      toolArguments: {
        label: ROLE_LABEL,
        objects: [
          { objectName: 'compny', canReadAllRecords: true },
          {
            objectName: 'person',
            fields: [{ fieldName: 'jobTitel', access: 'HIDDEN' }],
          },
        ],
      },
    });

    expect(refused.success).toBe(false);
    expect(refused.error).toContain('objects[0].objectName');
    expect(refused.error).toContain('Did you mean "company"?');
    expect(refused.error).toContain('objects[1].fields[0].fieldName');
    expect(
      (await listRolesThroughMcp()).map(({ label }) => label),
    ).not.toContain(ROLE_LABEL);
  });

  it('should name the objects a role could write without reading', async () => {
    const refused = await executeToolThroughMcp({
      toolName: 'save_role',
      toolArguments: {
        label: ROLE_LABEL,
        objects: [{ objectName: 'company', canUpdateAllRecords: true }],
      },
    });

    expect(refused.success).toBe(false);
    expect(refused.error).toContain('company');
  });

  it('should point to the existing role when its label is reused', async () => {
    const [existingRole] = await listRolesThroughMcp();
    const refused = await executeToolThroughMcp({
      toolName: 'save_role',
      toolArguments: { label: existingRole.label },
    });

    expect(refused.success).toBe(false);
    expect(refused.error).toContain(existingRole.id);
  });

  it('should refuse to change a non-editable role', async () => {
    const nonEditableRole = (await listRolesThroughMcp()).find(
      ({ label }) => label === WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_LABEL,
    );

    jestExpectToBeDefined(nonEditableRole);

    expect(
      await executeToolThroughMcp({
        toolName: 'save_role',
        toolArguments: { id: nonEditableRole.id, canReadAllRecords: true },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('is not editable'),
    });
  });

  // The seeded member role holds no settings flag, so it lacks ROLES
  describe('for a member without ROLES', () => {
    it('should hide the role category from the catalog', async () => {
      const catalog = await getMcpToolCatalog({
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(Object.keys(catalog)).not.toContain(ToolCategory.ROLE);
    });

    it('should tell the model which permission the role tools need', async () => {
      const result = await callMcpTool({
        toolName: 'learn_tools',
        toolArguments: { toolNames: ROLE_TOOL_NAMES },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(JSON.parse(result.content[0].text)).toMatchObject({
        tools: [],
        notFound: [],
        permissionDenied: ROLE_TOOL_NAMES.map((name) => ({
          name,
          missingPermission: 'the "Roles" permission',
        })),
      });
    });

    it.each(ROLE_TOOL_NAMES)('should refuse %s', async (toolName) => {
      const result = await callMcpTool({
        toolName: 'execute_tool',
        toolArguments: { toolName, arguments: {} },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: false,
        message: `Tool "${toolName}" needs the "Roles" permission`,
      });
    });
  });
});
