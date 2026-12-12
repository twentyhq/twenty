import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { ToolCategory } from 'twenty-shared/ai';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const INVITED_EMAIL = 'mcp-workspace-member-tools@example.com';

type InvitationSummary = { id: string; email: string; roleId: string | null };

const callWorkspaceMemberTool = async <TResult extends object = object>({
  toolName,
  toolArguments,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
  token?: string;
}): Promise<{ isError: boolean; output: ToolOutput<TResult> }> => {
  const result = await callMcpTool({
    toolName: 'execute_tool',
    toolArguments: { toolName, arguments: toolArguments },
    token,
  });

  return {
    isError: result.isError,
    output: JSON.parse(result.content[0].text),
  };
};

const listInvitations = async (): Promise<InvitationSummary[]> => {
  const { isError, output } = await callWorkspaceMemberTool<{
    invitations: InvitationSummary[];
  }>({
    toolName: 'list_workspace_invitations',
    toolArguments: {},
  });

  expect(isError).toBe(false);

  return output.result?.invitations ?? [];
};

describe('MCP workspace member tools (integration)', () => {
  afterAll(async () => {
    for (const { id, email } of await listInvitations()) {
      if (email === INVITED_EMAIL) {
        await callWorkspaceMemberTool({
          toolName: 'revoke_workspace_invitation',
          toolArguments: { id },
        });
      }
    }
  });

  it('should list the four tools to an admin', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(
      catalog[ToolCategory.WORKSPACE_MEMBER].map(({ name }) => name).sort(),
    ).toEqual([
      'invite_workspace_members',
      'list_workspace_invitations',
      'remove_workspace_member',
      'revoke_workspace_invitation',
    ]);
  });

  it('should list none to a member without the Workspace Members permission', async () => {
    const catalog = await getMcpToolCatalog({
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(catalog[ToolCategory.WORKSPACE_MEMBER] ?? []).toEqual([]);
  });

  it('should invite, list and revoke an invitation', async () => {
    const invite = await callWorkspaceMemberTool({
      toolName: 'invite_workspace_members',
      toolArguments: { emails: [INVITED_EMAIL, INVITED_EMAIL.toUpperCase()] },
    });

    expect(invite.isError).toBe(false);
    expect(invite.output).toMatchObject({
      success: true,
      result: {
        invitations: [
          { id: expect.any(String), email: INVITED_EMAIL, roleId: null },
        ],
        errors: [],
      },
    });

    const invitation = (await listInvitations()).find(
      ({ email }) => email === INVITED_EMAIL,
    );

    expect(invitation).toBeDefined();

    const reinvite = await callWorkspaceMemberTool({
      toolName: 'invite_workspace_members',
      toolArguments: { emails: [INVITED_EMAIL] },
    });

    expect(reinvite.output.result).toMatchObject({ invitations: [] });

    const revoke = await callWorkspaceMemberTool({
      toolName: 'revoke_workspace_invitation',
      toolArguments: { id: invitation?.id },
    });

    expect(revoke.isError).toBe(false);
    expect((await listInvitations()).map(({ email }) => email)).not.toContain(
      INVITED_EMAIL,
    );
  });

  it('should refuse to remove the caller', async () => {
    const { isError, output } = await callWorkspaceMemberTool({
      toolName: 'remove_workspace_member',
      toolArguments: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE },
    });

    expect(isError).toBe(true);
    expect(output).toMatchObject({
      success: false,
      error: expect.stringContaining(
        'leave a workspace from your own settings',
      ),
    });
  });
});
