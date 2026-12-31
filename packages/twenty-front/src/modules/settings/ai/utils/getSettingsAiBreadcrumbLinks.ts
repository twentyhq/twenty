import { t } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';

export const getSettingsAiBreadcrumbLinks = ({
  currentPageLabel,
}: {
  currentPageLabel: string;
}) => [
  {
    children: t`Workspace`,
    href: getSettingsPath(SettingsPath.General),
  },
  {
    children: t(SETTINGS_AI_PAGE.label),
    href: getSettingsPath(SettingsPath.AI),
  },
  { children: currentPageLabel },
];
