import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

// PageLayoutAccessService checks the page, whose type decides the permission
export const PAGE_LAYOUT_WIDGET_WRITE_ACCESS_POLICY: AccessPolicy = {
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
