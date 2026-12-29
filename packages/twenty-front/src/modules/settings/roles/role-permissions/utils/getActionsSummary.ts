import { SETTINGS_ROLE_ACTION_COUNT_ICONS } from '@/settings/roles/role-permissions/constants/SettingsRoleActionCountIcons';
import { t } from '@lingui/core/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { type IconComponent, IconEyeOff } from 'twenty-ui/icon';

export const getActionsSummary = (
  actions: { label: string; Icon: IconComponent }[],
): { label: string; Icon: IconComponent } => {
  if (!isNonEmptyArray(actions)) {
    return { label: t`No access`, Icon: IconEyeOff };
  }

  const [firstAction, ...otherActions] = actions;

  return {
    label: [
      firstAction.label,
      ...otherActions.map(({ label }) => label.toLocaleLowerCase()),
    ].join(', '),
    Icon: SETTINGS_ROLE_ACTION_COUNT_ICONS[actions.length] ?? firstAction.Icon,
  };
};
