import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const UNKNOWN_UNIVERSAL_IDENTIFIER = '6f3c1f0e-7f0b-4f0e-9a55-0d8f6f1b7c21';

const publishComponentArguments = {
  draftId: '20202020-0000-4000-8000-000000000001',
  checksum: 'a'.repeat(64),
};

type ApplicationChangeTestContext = {
  toolName: string;
  permissionLabel: string;
  toolArguments: Record<string, unknown>;
};

const applicationChangeTestCases: EachTestingContext<ApplicationChangeTestContext>[] =
  [
    {
      title: 'publish_front_component',
      context: {
        toolName: 'publish_front_component',
        permissionLabel: 'Create front components',
        toolArguments: publishComponentArguments,
      },
    },
    {
      title: 'install_application',
      context: {
        toolName: 'install_application',
        permissionLabel: 'Workspace Apps',
        toolArguments: { universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER },
      },
    },
    {
      title: 'uninstall_application',
      context: {
        toolName: 'uninstall_application',
        permissionLabel: 'Workspace Apps',
        toolArguments: { universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER },
      },
    },
    {
      title: 'update_application_variable',
      context: {
        toolName: 'update_application_variable',
        permissionLabel: 'Workspace Apps',
        toolArguments: {
          universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER,
          key: 'DEFAULT_CHANNEL',
          value: '#sales',
        },
      },
    },
  ];

describe('MCP application change tools refusals (integration)', () => {
  it.each(eachTestingContextFilter(applicationChangeTestCases))(
    'should refuse $title to a member without the permission it needs',
    async ({ context: { toolName, permissionLabel, toolArguments } }) => {
      const result = await callMcpTool({
        toolName: 'execute_tool',
        toolArguments: { toolName, arguments: toolArguments },
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });

      expect(result.isError).toBe(true);
      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: false,
        message: expect.stringContaining(
          `Tool "${toolName}" needs the "${permissionLabel}"`,
        ),
      });
    },
  );

  it('checks the draft without requiring a Twenty chat proposal for an MCP client', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'publish_front_component',
      toolArguments: publishComponentArguments,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    expect(output).toMatchObject({
      success: false,
      error: 'Component draft not found or expired.',
    });
  });

  it('should refuse to install an app Twenty has not reviewed', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'install_application',
      toolArguments: { universalIdentifier: UNKNOWN_UNIVERSAL_IDENTIFIER },
    });

    expect(output).toMatchObject({
      success: false,
      message: 'Only apps reviewed by Twenty can be installed by the AI',
    });
  });

  it('should refuse to uninstall an application that is part of Twenty', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'uninstall_application',
      toolArguments: {
        universalIdentifier: TWENTY_STANDARD_APPLICATION.universalIdentifier,
      },
    });

    expect(output).toMatchObject({
      success: false,
      message: expect.stringContaining('cannot be uninstalled'),
    });
  });
});
