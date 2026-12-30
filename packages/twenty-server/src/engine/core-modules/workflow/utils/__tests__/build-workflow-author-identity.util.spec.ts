import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildWorkflowAuthorIdentity } from 'src/engine/core-modules/workflow/utils/build-workflow-author-identity.util';

const buildAuthContext = (authContext: object) =>
  authContext as WorkspaceAuthContext;

describe('buildWorkflowAuthorIdentity', () => {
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
    expect(buildWorkflowAuthorIdentity(buildAuthContext(authContext))).toEqual(
      expected,
    );
  });

  it.each([undefined, buildAuthContext({ type: 'system' })])(
    'names nobody when there is no author',
    (authContext) => {
      expect(buildWorkflowAuthorIdentity(authContext)).toBeNull();
    },
  );
});
