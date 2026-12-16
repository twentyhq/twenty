import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';

type AccountGroupApplicationSettingsTabBase = {
  tab: SingleTabProps;
  applicationWithPreferences: ApplicationWithPreferences;
};

export type AccountGroupApplicationSettingsTab =
  | (AccountGroupApplicationSettingsTabBase & {
      kind: 'customSettings';
      frontComponentId: string;
    })
  | (AccountGroupApplicationSettingsTabBase & { kind: 'variables' });
