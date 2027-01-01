import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { type RoleManifest } from 'twenty-shared/application';

export const settingsDraftRoleFamilyState = createAtomFamilyState<
  RoleManifest,
  string
>({
  key: 'settingsDraftRoleFamilyState',
  scope: 'routed-flow',
  defaultValue: DEFAULT_SETTINGS_DRAFT_ROLE,
});
