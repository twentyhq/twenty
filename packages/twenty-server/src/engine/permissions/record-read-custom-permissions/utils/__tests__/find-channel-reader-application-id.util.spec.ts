import { findChannelReaderApplicationId } from 'src/engine/permissions/record-read-custom-permissions/utils/find-channel-reader-application-id.util';

const applicationPrincipal = {
  type: 'application' as const,
  applicationId: 'application-1',
  roleId: 'role-1',
};

describe('findChannelReaderApplicationId', () => {
  it('should return the application reading for itself', () => {
    expect(
      findChannelReaderApplicationId({
        mainPrincipal: {
          type: 'application',
          applicationId: 'application-1',
          roleIds: ['role-1'],
        },
        applicationPrincipal,
      }),
    ).toBe('application-1');
  });

  it('should return the application of an agent', () => {
    expect(
      findChannelReaderApplicationId({
        mainPrincipal: {
          type: 'agent',
          agentId: 'agent-1',
          roleIds: ['role-2'],
        },
        applicationPrincipal,
      }),
    ).toBe('application-1');
  });

  it('should return nothing for a webhook', () => {
    expect(
      findChannelReaderApplicationId({
        mainPrincipal: {
          type: 'webhook',
          webhookId: 'webhook-1',
          roleIds: ['role-2'],
        },
        applicationPrincipal: { type: 'customApplication' },
      }),
    ).toBeUndefined();
  });

  it('should return nothing for an API key running in an application', () => {
    expect(
      findChannelReaderApplicationId({
        mainPrincipal: {
          type: 'apiKey',
          apiKeyId: 'api-key-1',
          roleIds: ['role-2'],
        },
        applicationPrincipal,
      }),
    ).toBeUndefined();
  });
});
