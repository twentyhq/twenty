import { SettingsAdminTabContent } from '@/settings/admin-panel/components/SettingsAdminTabContent';
import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_ADMIN_TABS_ID } from '@/settings/admin-panel/constants/SettingsAdminTabsId';
import { useSettingsAdminTabs } from '@/settings/admin-panel/hooks/useSettingsAdminTabs';
import { isSettingsAdminHashOnDisabledTab } from '@/settings/admin-panel/utils/isSettingsAdminHashOnDisabledTab';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { useSettingsActiveTabId } from '@/settings/components/layout/useSettingsActiveTabId';
import { useLingui } from '@lingui/react/macro';
import { Navigate, useLocation } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

export const SettingsAdmin = () => {
  const { t } = useLingui();
  const pageLabel = t(SETTINGS_ADMIN_PAGE.label);
  const tabs = useSettingsAdminTabs();
  const location = useLocation();
  const activeTabId = useSettingsActiveTabId(
    SETTINGS_ADMIN_TABS_ID,
    tabs.filter((tab) => !tab.disabled).map((tab) => tab.id),
  );

  if (location.hash === '#enterprise') {
    return <Navigate to={{ ...location, hash: '#organization' }} replace />;
  }

  if (isSettingsAdminHashOnDisabledTab({ hash: location.hash, tabs })) {
    return <Navigate to={{ ...location, hash: '' }} replace />;
  }

  return (
    <SettingsPageLayout
      title={pageLabel}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Administration`}
          tabs={tabs}
          componentInstanceId={SETTINGS_ADMIN_TABS_ID}
        />
      }
      links={[
        {
          children: t`Other`,
          href: getSettingsPath(SettingsPath.AdminPanel),
        },
        { children: pageLabel },
      ]}
    >
      <SettingsPageContainer>
        <SettingsAdminTabContent activeTabId={activeTabId} />
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
