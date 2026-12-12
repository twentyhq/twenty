import { buildApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/build-application-proposal.util';

const UNIVERSAL_IDENTIFIER = '7a3f1c2e-0b5d-4e8a-9c61-2f4d8b9e1a07';

const APPLICATION_SUMMARY = {
  universalIdentifier: UNIVERSAL_IDENTIFIER,
  name: 'Slack',
  isReviewedByTwenty: true,
  hasMcpServers: false,
  objects: [{ universalIdentifier: 'object-id', labelPlural: 'Channels' }],
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
  billsCredits: false,
  billingPrices: [],
  variablesToConfigure: [],
  settingsUrl: 'https://acme.twenty.com/settings/applications/app-id',
};

const INSTALLED_APPLICATION = {
  ...APPLICATION_SUMMARY,
  id: 'app-id',
  canBeUninstalled: true,
  isConfigured: true,
  variables: [
    {
      key: 'DEFAULT_CHANNEL',
      label: 'Default channel',
      isSecret: false,
      isRequired: false,
      isSet: true,
      isPerUser: false,
      value: '#sales',
    },
    {
      key: 'SLACK_BOT_TOKEN',
      label: 'Bot token',
      isSecret: true,
      isRequired: true,
      isSet: true,
      isPerUser: false,
    },
  ],
};

const buildBaseProposal = ({
  toolName,
  args,
}: {
  toolName: string;
  args: Record<string, unknown>;
}) => ({
  toolName,
  toolLabel: toolName,
  summary: 'Do it',
  arguments: args,
});

const executeToolReturning = (result: Record<string, unknown>) =>
  jest.fn().mockResolvedValue({ success: true, message: '', result });

describe('buildApplicationProposal', () => {
  it('snapshots the marketplace listing for an install', async () => {
    const executeTool = executeToolReturning({
      application: APPLICATION_SUMMARY,
      isInstalled: false,
    });

    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'install_application',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
        },
      }),
      executeTool,
    });

    expect(executeTool).toHaveBeenCalledTimes(1);
    expect(executeTool).toHaveBeenCalledWith({
      toolName: 'get_marketplace_application',
      args: { universalIdentifier: UNIVERSAL_IDENTIFIER },
    });
    expect(resolution).toMatchObject({
      proposal: {
        template: 'application',
        application: { action: 'install', name: 'Slack' },
      },
    });
  });

  it('refuses to propose installing an app that is already installed', async () => {
    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'install_application',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
        },
      }),
      executeTool: executeToolReturning({
        application: APPLICATION_SUMMARY,
        isInstalled: true,
      }),
    });

    expect(resolution).toEqual({
      error: 'This application is already installed.',
    });
  });

  it('passes on the refusal for an unreviewed listing', async () => {
    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'install_application',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
        },
      }),
      executeTool: jest.fn().mockResolvedValue({
        success: false,
        message: 'No reviewed marketplace listing has this identifier',
      }),
    });

    expect(resolution).toEqual({
      error: 'No reviewed marketplace listing has this identifier',
    });
  });

  it('describes the objects lost on uninstall', async () => {
    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'uninstall_application',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
        },
      }),
      executeTool: executeToolReturning({
        applications: [INSTALLED_APPLICATION],
      }),
    });

    expect(resolution).toMatchObject({
      proposal: {
        application: {
          action: 'uninstall',
          objects: [{ labelPlural: 'Channels' }],
        },
      },
    });
  });

  it('shows the current value of a setting being changed', async () => {
    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'update_application_variable',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
          key: 'DEFAULT_CHANNEL',
          value: '#revenue',
        },
      }),
      executeTool: executeToolReturning({
        applications: [INSTALLED_APPLICATION],
      }),
    });

    expect(resolution).toMatchObject({
      proposal: {
        application: {
          action: 'updateVariable',
          variable: { key: 'DEFAULT_CHANNEL', currentValue: '#sales' },
        },
      },
    });
  });

  it('never proposes a secret, so its value stays out of the conversation', async () => {
    const resolution = await buildApplicationProposal({
      baseProposal: buildBaseProposal({
        toolName: 'update_application_variable',
        args: {
          universalIdentifier: UNIVERSAL_IDENTIFIER,
          key: 'SLACK_BOT_TOKEN',
          value: 'xoxb-secret',
        },
      }),
      executeTool: executeToolReturning({
        applications: [INSTALLED_APPLICATION],
      }),
    });

    expect(resolution).toEqual({
      error: expect.stringContaining('cannot be set through the AI'),
    });
    expect(JSON.stringify(resolution)).not.toContain('xoxb-secret');
  });
});
