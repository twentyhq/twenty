import {
  ApiKeyException,
  ApiKeyExceptionCode,
} from 'src/engine/core-modules/api-key/exceptions/api-key.exception';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

const MEMBER_IDENTITY: RunIdentity = {
  authority: { type: 'workspaceMember', workspaceMemberId: 'member-id' },
  limits: [{ type: 'agent', agentId: 'agent-id' }],
};

const findAuthContext = ({
  identity,
  resolveWorkspaceMember = jest.fn(),
  validateApiKey = jest.fn(),
}: {
  identity: RunIdentity;
  resolveWorkspaceMember?: jest.Mock;
  validateApiKey?: jest.Mock;
}) =>
  new RunIdentityService(
    { resolveWorkspaceMember } as never,
    { validateApiKey } as never,
  ).findAuthContext({
    workspace: { id: 'workspace-id' } as never,
    identity,
    application: { id: 'application-id' } as never,
  });

describe('RunIdentityService', () => {
  it('acts as the member within the limits of the run', async () => {
    await expect(
      findAuthContext({
        identity: MEMBER_IDENTITY,
        resolveWorkspaceMember: jest
          .fn()
          .mockResolvedValue({ type: 'user', workspaceMemberId: 'member-id' }),
      }),
    ).resolves.toMatchObject({
      type: 'user',
      workspaceMemberId: 'member-id',
      application: { id: 'application-id' },
      limits: MEMBER_IDENTITY.limits,
    });
  });

  it('acts as the workflow when the run has its own role, which its tokens inherit', async () => {
    await expect(
      findAuthContext({
        identity: {
          authority: { type: 'workflow', workflowId: 'workflow-id' },
          limits: MEMBER_IDENTITY.limits,
        },
      }),
    ).resolves.toMatchObject({
      type: 'application',
      application: { id: 'application-id' },
      workflowId: 'workflow-id',
      limits: [
        ...MEMBER_IDENTITY.limits,
        { type: 'workflow', workflowId: 'workflow-id' },
      ],
    });
  });

  it('finds nothing once the member is gone', async () => {
    await expect(
      findAuthContext({
        identity: MEMBER_IDENTITY,
        resolveWorkspaceMember: jest
          .fn()
          .mockRejectedValue(
            new AuthException('Gone', AuthExceptionCode.UNAUTHENTICATED),
          ),
      }),
    ).resolves.toBeNull();
  });

  it('finds nothing once the API key is revoked', async () => {
    await expect(
      findAuthContext({
        identity: {
          authority: { type: 'apiKey', apiKeyId: 'api-key-id' },
          limits: [],
        },
        validateApiKey: jest
          .fn()
          .mockRejectedValue(
            new ApiKeyException('Revoked', ApiKeyExceptionCode.API_KEY_REVOKED),
          ),
      }),
    ).resolves.toBeNull();
  });

  it('does not mistake a failure for a missing member', async () => {
    const error = new Error('db down');

    await expect(
      findAuthContext({
        identity: MEMBER_IDENTITY,
        resolveWorkspaceMember: jest.fn().mockRejectedValue(error),
      }),
    ).rejects.toBe(error);
  });
});
