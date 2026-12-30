import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { type FeatureFlagKey } from 'twenty-shared/types';

import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

export type AccessPolicy = {
  authPrincipals: AuthPrincipalGuardConfig;
  requiredPermissionFlags: TwentyPermissionFlag[];
  // Only for endpoints that check the same flags again on the item they act on
  acceptsPermissionOnOneItem?: true;
  requiredFeatureFlags?: FeatureFlagKey[];
};
