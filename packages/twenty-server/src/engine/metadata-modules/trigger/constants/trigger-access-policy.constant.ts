import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// The permission a call needs depends on its target, so TriggerTargetAccessService checks it
export const TRIGGER_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};
