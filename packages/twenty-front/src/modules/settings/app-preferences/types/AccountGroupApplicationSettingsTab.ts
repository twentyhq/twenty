import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';

export type AccountGroupApplicationSettingsTab = {
  tab: SingleTabProps;
  applicationWithPreferences: ApplicationWithPreferences;
  // Null for an app without a settings page, whose tab lists its variables.
  frontComponentId: string | null;
};
