import { type PermissionFlagType } from 'twenty-shared/constants';
import { type FeatureFlagKey } from 'twenty-shared/types';

import { type AuthPrincipalGuardConfig } from 'src/engine/guards/types/auth-principal-guard-config.type';

export type AccessPolicy = {
  authPrincipals: AuthPrincipalGuardConfig;
  requiredPermissionFlags: PermissionFlagType[];
  requiredFeatureFlags?: FeatureFlagKey[];
  // Only for endpoints that confine an application token to its own application
  isApplicationExemptFromPermissionFlags?: true;
};
