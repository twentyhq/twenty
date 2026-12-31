import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

// A trigger derived from its target is seen and removed with it
export const COMPANION_TRIGGER_DEFAULT_PROPERTIES = {
  inboxThreadId: null,
  expiresAt: null,
  isPrivate: false,
  createdByUserWorkspaceId: null,
} as const satisfies Partial<UniversalFlatTrigger>;
