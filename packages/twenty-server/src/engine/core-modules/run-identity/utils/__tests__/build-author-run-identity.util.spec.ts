import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildAuthorRunIdentity } from 'src/engine/core-modules/run-identity/utils/build-author-run-identity.util';

const buildAuthContext = (authContext: object) =>
  authContext as WorkspaceAuthContext;

describe('buildAuthorRunIdentity', () => {
  it.each([
    [
      'a member acting through an agent',
      { type: 'user', workspaceMemberId: 'member-id', agentId: 'agent-id' },
      {
        authority: { type: 'workspaceMember', workspaceMemberId: 'member-id' },
        limits: [{ type: 'agent', agentId: 'agent-id' }],
      },
    ],
    [
      'an API key',
      { type: 'apiKey', apiKey: { id: 'api-key-id' } },
      { authority: { type: 'apiKey', apiKeyId: 'api-key-id' }, limits: [] },
    ],
    [
      'an application, within the access of that application',
      { type: 'application', application: { id: 'application-id' } },
      {
        authority: { type: 'application' },
        limits: [{ type: 'application', applicationId: 'application-id' }],
      },
    ],
  ])('runs as %s', (_author, authContext, expected) => {
    expect(buildAuthorRunIdentity(buildAuthContext(authContext))).toEqual(
      expected,
    );
  });

  it.each([undefined, buildAuthContext({ type: 'system' })])(
    'names nobody when there is no author',
    (authContext) => {
      expect(buildAuthorRunIdentity(authContext)).toBeNull();
    },
  );
});
