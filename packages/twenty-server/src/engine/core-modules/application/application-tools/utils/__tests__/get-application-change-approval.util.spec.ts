import { getApplicationChangeApproval } from 'src/engine/core-modules/application/application-tools/utils/get-application-change-approval.util';

describe('getApplicationChangeApproval', () => {
  const toolName = 'install_application';

  it('approves a call the user approved on the Twenty card', () => {
    expect(
      getApplicationChangeApproval({
        context: { approvedToolName: toolName },
        toolName,
        actionDescription: 'Installing Slack',
      }),
    ).toEqual({ isApproved: true, isApprovedInTwenty: true });
  });

  it('approves an external MCP client call without granting it Twenty approval', () => {
    expect(
      getApplicationChangeApproval({
        context: { isMcpClientCall: true },
        toolName,
        actionDescription: 'Installing Slack',
      }),
    ).toEqual({ isApproved: true, isApprovedInTwenty: false });
  });

  it('refuses a direct call from an in-app agent and points it to propose_tool_call', () => {
    const approval = getApplicationChangeApproval({
      context: {},
      toolName,
      actionDescription: 'Installing Slack',
    });

    expect(approval.isApproved).toBe(false);
    expect(!approval.isApproved && approval.output.error).toContain(
      'propose_tool_call',
    );
  });

  it('refuses when the approval was given for another tool', () => {
    expect(
      getApplicationChangeApproval({
        context: { approvedToolName: 'uninstall_application' },
        toolName,
        actionDescription: 'Installing Slack',
      }).isApproved,
    ).toBe(false);
  });
});
