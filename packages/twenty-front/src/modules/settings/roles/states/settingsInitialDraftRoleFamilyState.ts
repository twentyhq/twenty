import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type RoleManifest } from 'twenty-shared/application';

// Saved role the draft was last reconciled with, kept outside components so a
// remounted surface can still tell a clean draft from one with unsaved edits
export const settingsInitialDraftRoleFamilyState = createAtomFamilyState<
  RoleManifest | undefined,
  string
>({
  key: 'settingsInitialDraftRoleFamilyState',
  scope: 'routed-flow',
  defaultValue: undefined,
});
