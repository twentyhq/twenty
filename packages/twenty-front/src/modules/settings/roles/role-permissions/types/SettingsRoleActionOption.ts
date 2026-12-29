import { type IconComponent } from 'twenty-ui/icon';

export type SettingsRoleActionOption<TAction extends string> = {
  value: TAction;
  label: string;
  Icon: IconComponent;
  isLocked: boolean;
  description?: string;
};
