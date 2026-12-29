import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { TRIGGER_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-access-policy.constant';

// An application declares its triggers in its manifest
export const TRIGGER_CREATE_ACCESS_POLICY: AccessPolicy = {
  ...TRIGGER_ACCESS_POLICY,
  authPrincipals: {
    ...TRIGGER_ACCESS_POLICY.authPrincipals,
    application: false,
  },
};
