import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

export const APPLICATION_RUN_IDENTITY: RunIdentity = {
  authority: { type: 'application' },
  limits: [],
};
