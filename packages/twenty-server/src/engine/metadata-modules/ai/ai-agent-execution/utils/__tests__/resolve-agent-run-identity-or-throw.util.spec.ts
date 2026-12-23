import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { resolveAgentRunIdentityOrThrow } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-identity-or-throw.util';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';

const ROLE_LIMITED_OAUTH_CLIENT = {
  id: 'oauth-client-id',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
  requestedRoleId: 'role-id',
};

describe('resolveAgentRunIdentityOrThrow', () => {
  it('acts as the application calling on its own', () => {
    expect(
      resolveAgentRunIdentityOrThrow({
        authContext: { type: 'application', application: {} } as never,
        requestUserWorkspaceId: null,
      }),
    ).toEqual({ authority: { type: 'application' }, limits: [] });
  });

  it('acts as the member it is asked to run as', () => {
    expect(
      resolveAgentRunIdentityOrThrow({
        authContext: { type: 'application', application: {} } as never,
        requestUserWorkspaceId: null,
        runAsWorkspaceMemberId: 'member-id',
      }).authority,
    ).toEqual({ type: 'workspaceMember', workspaceMemberId: 'member-id' });
  });

  it('keeps a member limited to the role of the OAuth client they call through', () => {
    expect(
      resolveAgentRunIdentityOrThrow({
        authContext: {
          type: 'user',
          workspaceMemberId: 'member-id',
          application: ROLE_LIMITED_OAUTH_CLIENT,
        } as never,
        requestUserWorkspaceId: 'user-workspace-id',
      }),
    ).toEqual({
      authority: { type: 'workspaceMember', workspaceMemberId: 'member-id' },
      limits: [{ type: 'application', applicationId: 'oauth-client-id' }],
    });
  });

  it('refuses a user token without a member rather than acting as its application', () => {
    expect(() =>
      resolveAgentRunIdentityOrThrow({
        authContext: { type: 'application', application: {} } as never,
        requestUserWorkspaceId: 'user-workspace-id',
      }),
    ).toThrow(
      expect.objectContaining({ code: AiExceptionCode.RUN_AGENT_NOT_ALLOWED }),
    );
  });
});
