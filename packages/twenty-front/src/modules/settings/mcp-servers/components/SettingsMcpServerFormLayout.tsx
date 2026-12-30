import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SETTINGS_APPLICATIONS_PAGE } from '@/settings/applications/constants/SettingsApplicationsPage';
import { SETTINGS_APPLICATIONS_TABS } from '@/settings/applications/constants/SettingsApplicationsTabs';

type SettingsMcpServerFormLayoutProps = {
  title: string;
  breadcrumbTitle: string;
  actionButton: ReactNode;
  children: ReactNode;
};

export const SettingsMcpServerFormLayout = ({
  title,
  breadcrumbTitle,
  actionButton,
  children,
}: SettingsMcpServerFormLayoutProps) => {
  const { t } = useLingui();

  return (
    <SettingsPageLayout
      title={title}
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t(SETTINGS_APPLICATIONS_PAGE.label),
          href: getSettingsPath(
            SettingsPath.Applications,
            undefined,
            undefined,
            SETTINGS_APPLICATIONS_TABS.TABS_IDS.INSTALLED,
          ),
        },
        { children: breadcrumbTitle },
      ]}
      actionButton={actionButton}
    >
      <SettingsPageContainer>{children}</SettingsPageContainer>
    </SettingsPageLayout>
  );
};
