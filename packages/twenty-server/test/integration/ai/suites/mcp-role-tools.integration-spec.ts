import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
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
  'create_role',
  'update_role',
  'delete_role',
  'assign_role_to_workspace_member',
  'set_object_permissions',
  'upsert_field_permissions',
  'set_permission_flags',
  'set_row_level_permission_rules',
];

const ROLE_LABEL = 'MCP role tools integration role';
const RENAMED_ROLE_LABEL = `${ROLE_LABEL} renamed`;

type RoleSummary = { id: string; label: string };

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

  it('should create, restrict, rename and delete a role', async () => {
    const created = await executeToolThroughMcp<RoleSummary>({
      toolName: 'create_role',
      toolArguments: { label: ROLE_LABEL, canReadAllObjectRecords: true },
    });

    expect(created).toMatchObject({
      success: true,
      message: `Role "${ROLE_LABEL}" created`,
      result: { label: ROLE_LABEL, canReadAllObjectRecords: true },
    });

    const roleId = created.result?.id;

    jestExpectToBeDefined(roleId);
    expect((await listRolesThroughMcp()).map(({ id }) => id)).toContain(roleId);

    const readOnlyFlags = {
      canReadObjectRecords: true,
      canUpdateObjectRecords: false,
      canSoftDeleteObjectRecords: false,
      canDestroyObjectRecords: false,
    };

    const restricted = await executeToolThroughMcp({
      toolName: 'set_object_permissions',
      toolArguments: {
        roleId,
        objectPermissions: [{ objectName: 'company', ...readOnlyFlags }],
      },
    });

    expect(restricted).toMatchObject({
      success: true,
      message: 'Object permissions updated',
      result: {
        roleId,
        objectPermissions: [
          {
            objectMetadataId: await findObjectMetadataIdByName('company'),
            ...readOnlyFlags,
          },
        ],
      },
    });

    const flagsSetUnderOldName = await executeToolThroughMcp({
      toolName: 'upsert_permission_flags',
      toolArguments: { roleId, permissionFlagKeys: ['WORKFLOWS'] },
    });

    expect(flagsSetUnderOldName).toMatchObject({
      success: true,
      result: { roleId, permissionFlags: ['WORKFLOWS'] },
    });

    const fieldRestricted = await executeToolThroughMcp({
      toolName: 'upsert_field_permissions',
      toolArguments: {
        roleId,
        fieldPermissions: [
          {
            objectName: 'company',
            fieldName: 'employees',
            canReadFieldValue: false,
          },
        ],
      },
    });

    expect(fieldRestricted).toMatchObject({
      success: true,
      result: {
        roleId,
        fieldPermissions: [
          {
            objectMetadataId: await findObjectMetadataIdByName('company'),
            fieldMetadataId: expect.any(String),
            canReadFieldValue: false,
          },
        ],
      },
    });

    expect(
      await executeToolThroughMcp({
        toolName: 'upsert_object_permissions',
        toolArguments: { roleId, objectPermissions: [] },
      }),
    ).toMatchObject({
      success: true,
      result: { roleId, objectPermissions: [] },
    });

    const rolesAfterClearing = await executeToolThroughMcp<{
      roles: (RoleSummary & { objectPermissions: unknown[] })[];
    }>({ toolName: 'list_roles', toolArguments: {} });

    expect(
      rolesAfterClearing.result?.roles.find(({ id }) => id === roleId)
        ?.objectPermissions,
    ).toEqual([]);

    const renamed = await executeToolThroughMcp<RoleSummary>({
      toolName: 'update_role',
      toolArguments: { id: roleId, label: RENAMED_ROLE_LABEL },
    });

    expect(renamed).toMatchObject({
      success: true,
      message: `Role "${RENAMED_ROLE_LABEL}" updated`,
      result: { id: roleId, label: RENAMED_ROLE_LABEL },
    });

    const deleted = await executeToolThroughMcp({
      toolName: 'delete_role',
      toolArguments: { id: roleId },
    });

    expect(deleted).toEqual({
      success: true,
      message: `Role "${RENAMED_ROLE_LABEL}" deleted`,
      result: { id: roleId, label: RENAMED_ROLE_LABEL },
    });
    expect((await listRolesThroughMcp()).map(({ id }) => id)).not.toContain(
      roleId,
    );
  });

  it('should refuse row-level rules on a non-editable role', async () => {
    const nonEditableRole = (await listRolesThroughMcp()).find(
      ({ label }) => label === WORKSPACE_CUSTOM_APPLICATION_GRANTED_ROLE_LABEL,
    );

    jestExpectToBeDefined(nonEditableRole);

    const refused = await executeToolThroughMcp({
      toolName: 'set_row_level_permission_rules',
      toolArguments: {
        roleId: nonEditableRole.id,
        objectName: 'company',
        rules: [{ predicateGroups: [{ logicalOperator: 'AND' }] }],
      },
    });

    expect(refused).toMatchObject({
      success: false,
      error: expect.stringContaining('Role is not editable'),
    });

    const rolesWithRules = await executeToolThroughMcp<{
      roles: (RoleSummary & {
        rowLevelPermissionRules: unknown[];
      })[];
    }>({
      toolName: 'list_roles',
      toolArguments: { includeRowLevelPermissionRules: true },
    });

    expect(
      rolesWithRules.result?.roles.find(({ id }) => id === nonEditableRole.id)
        ?.rowLevelPermissionRules,
    ).toEqual([]);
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
