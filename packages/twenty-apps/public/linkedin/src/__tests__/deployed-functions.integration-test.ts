import { describe, expect, it } from 'vitest';

import { executeDeployedFunctionOrThrow } from './execute-deployed-function-or-throw';

describe('LinkedIn app deployed functions', () => {
  it('returns no personal account options for a run without a member', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-list-account-options',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual([]);
  });

  it.each([
    'linkedin-send-message-action',
    'linkedin-send-connection-request-action',
  ])(
    'rejects an unavailable account when executing %s',
    async (functionName) => {
      const execution = await executeDeployedFunctionOrThrow({
        functionName,
        payload: {
          connectedAccountId: '5b43def5-f2dd-44ca-bb70-8925d2617a29',
          recipientProfileUrl: 'https://www.linkedin.com/in/ada-lovelace',
          messageText: 'Hello',
        },
      });

      expect(execution.status).toBe('SUCCESS');
      expect(execution.data).toEqual({
        success: false,
        error:
          'This LinkedIn account is unavailable to the member running the workflow. Personal accounts require a run as their owner.',
      });
    },
  );

  it('points the workspace settings page to the member app preferences', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-health-check',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toMatchObject({
      status: 'INFO',
      action: {
        location: `/settings/app-preferences/${execution.applicationId}`,
      },
    });
  });

  it('binds no channel on install when no LinkedIn account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-post-install',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      boundChannelCount: 0,
      keptOnAllChatsConnectionCount: 0,
    });
  });

  it('uninstalls cleanly when no LinkedIn account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-uninstall',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      removedConnectionCount: 0,
    });
  });
});
