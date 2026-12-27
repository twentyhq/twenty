import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type RoleManifest } from 'twenty-shared/application';

export const coreAgentDraftRoleFamilyState = createAtomFamilyState<
  RoleManifest,
  string
>({
  key: 'coreAgentDraftRoleFamilyState',
  defaultValue: DEFAULT_SETTINGS_DRAFT_ROLE,
});
