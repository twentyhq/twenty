import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export const MCP_SERVER_AUTH_PRINCIPALS: AccessPolicy['authPrincipals'] = {
  userSession: {
    standard: true,
    impersonated: true,
    playground: true,
    workspaceAgnostic: false,
  },
  apiKey: true,
  oauthClient: true,
  application: true,
};
