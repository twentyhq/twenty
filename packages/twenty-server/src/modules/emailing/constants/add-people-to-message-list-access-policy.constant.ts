import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// The job runs for a workspace member, and object permissions decide what it may add
export const ADD_PEOPLE_TO_MESSAGE_LIST_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: { withUser: true, withoutUser: false },
    application: { withUser: true, withoutUser: false },
  },
  requiredPermissionFlags: [],
};
