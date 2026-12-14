import { canOpenFrontComponentMcpAppSession } from 'src/engine/api/mcp/utils/can-open-front-component-mcp-app-session.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

const workspace = { id: 'workspace-id' };
const installedApplication = {
  id: 'application-id',
  sourceType: ApplicationRegistrationSourceType.NPM,
};
const oauthClient = {
  id: 'oauth-client-id',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
};

const memberFields = {
  workspace,
  user: { id: 'user-id' },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
  workspaceMember: { id: 'workspace-member-id' },
  userSessionVariant: 'standard',
};

const CASES: [string, object | undefined, boolean][] = [
  ['a member session', { type: 'user', ...memberFields }, true],
  [
    'an impersonated member session',
    { type: 'user', ...memberFields, userSessionVariant: 'serverImpersonated' },
    true,
  ],
  [
    'a member connected through an OAuth client',
    { type: 'user', ...memberFields, application: oauthClient },
    true,
  ],
  [
    'a member connected through an OAuth client limited by its own role',
    {
      type: 'user',
      ...memberFields,
      application: { ...oauthClient, requestedRoleId: 'role-id' },
    },
    false,
  ],
  [
    'a playground session',
    { type: 'user', ...memberFields, userSessionVariant: 'playground' },
    false,
  ],
  [
    'a member acting through an installed application',
    { type: 'user', ...memberFields, application: installedApplication },
    false,
  ],
  [
    'a member still activating the workspace',
    {
      type: 'pendingActivationUser',
      workspace,
      user: { id: 'user-id' },
      userWorkspaceId: 'user-workspace-id',
    },
    false,
  ],
  [
    'an API key',
    { type: 'apiKey', workspace, apiKey: { id: 'api-key-id' } },
    false,
  ],
  [
    'an OAuth client without a user',
    { type: 'application', workspace, application: oauthClient },
    false,
  ],
  ['a caller without an auth context', undefined, false],
];

describe('canOpenFrontComponentMcpAppSession', () => {
  it.each(CASES)('should answer for %s', (_, authContext, expected) => {
    expect(
      canOpenFrontComponentMcpAppSession(
        authContext as WorkspaceAuthContext | undefined,
      ),
    ).toBe(expected);
  });
});
