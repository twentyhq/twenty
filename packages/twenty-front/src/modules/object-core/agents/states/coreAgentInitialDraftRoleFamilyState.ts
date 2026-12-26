import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type RoleManifest } from 'twenty-shared/application';

export const coreAgentInitialDraftRoleFamilyState = createAtomFamilyState<
  RoleManifest | undefined,
  string
>({
  key: 'coreAgentInitialDraftRoleFamilyState',
  defaultValue: undefined,
});
