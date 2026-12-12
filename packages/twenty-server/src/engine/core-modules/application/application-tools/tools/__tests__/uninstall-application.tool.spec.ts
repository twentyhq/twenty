import { type ApplicationUninstallRunnerService } from 'src/engine/core-modules/application/application-install/services/application-uninstall-runner.service';
import { type ApplicationToolsService } from 'src/engine/core-modules/application/application-tools/services/application-tools.service';
import { UninstallApplicationTool } from 'src/engine/core-modules/application/application-tools/tools/uninstall-application.tool';
import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

const UNIVERSAL_IDENTIFIER = '7a3f1c2e-0b5d-4e8a-9c61-2f4d8b9e1a07';
const SETTINGS_URL = 'https://acme.twenty.com/settings/applications/app-id';

const uninstall = async ({
  context,
  doesHoldData,
}: {
  context: Partial<ToolContext>;
  doesHoldData: boolean;
}) => {
  const uninstallApplication = jest.fn();
  const tool = new UninstallApplicationTool(
    {
      doesApplicationHoldData: jest.fn().mockResolvedValue(doesHoldData),
      buildSettingsUrl: jest.fn().mockReturnValue(SETTINGS_URL),
    } as unknown as ApplicationToolsService,
    {
      findOneApplication: jest.fn().mockResolvedValue({
        id: 'app-id',
        name: 'Slack',
        canBeUninstalled: true,
      }),
    } as unknown as ApplicationService,
    { uninstallApplication } as unknown as ApplicationUninstallRunnerService,
  );
  const output = await tool.execute({
    input: { universalIdentifier: UNIVERSAL_IDENTIFIER },
    context: { workspaceId: 'workspace-id', ...context },
  });

  return { output, uninstallApplication };
};

describe('UninstallApplicationTool', () => {
  it('sends an MCP client to Twenty when the uninstall deletes data', async () => {
    const { output, uninstallApplication } = await uninstall({
      context: { isMcpClientCall: true },
      doesHoldData: true,
    });

    expect(output).toMatchObject({
      success: false,
      error: expect.stringContaining(SETTINGS_URL),
    });
    expect(uninstallApplication).not.toHaveBeenCalled();
  });

  it.each([
    [
      'an MCP client removing an app without data',
      { isMcpClientCall: true },
      false,
    ],
    [
      'a person who approved it in Twenty',
      { approvedToolName: 'uninstall_application' },
      true,
    ],
  ])('uninstalls for %s', async (_description, context, doesHoldData) => {
    const { output, uninstallApplication } = await uninstall({
      context,
      doesHoldData,
    });

    expect(output.success).toBe(true);
    expect(uninstallApplication).toHaveBeenCalledTimes(1);
    expect(uninstallApplication).toHaveBeenCalledWith({
      universalIdentifier: UNIVERSAL_IDENTIFIER,
      workspaceId: 'workspace-id',
    });
  });
});
