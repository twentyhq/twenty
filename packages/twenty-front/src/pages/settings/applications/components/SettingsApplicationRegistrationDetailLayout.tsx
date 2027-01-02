import { type ReactNode } from 'react';
import { type ApplicationRegistration } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';
import { Avatar, Tag } from 'twenty-ui/primitives/data-display';
import {
  IconInfoCircle,
  IconKey,
  IconSettings,
  IconWorld,
} from 'twenty-ui/icon';

import { APPLICATION_REGISTRATION_CONFIG_TAB_ID } from '@/settings/application-registrations/constants/ApplicationRegistrationConfigTabId';
import { type ApplicationRegistrationData } from '~/pages/settings/applications/tabs/types/ApplicationRegistrationData';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { SettingsApplicationRegistrationConfigTab } from '~/pages/settings/applications/tabs/SettingsApplicationRegistrationConfigTab';
import { SettingsApplicationRegistrationDistributionTab } from '~/pages/settings/applications/tabs/SettingsApplicationRegistrationDistributionTab';
import { SettingsApplicationRegistrationGeneralTab } from '~/pages/settings/applications/tabs/SettingsApplicationRegistrationGeneralTab';
import { SettingsApplicationRegistrationOAuthTab } from '~/pages/settings/applications/tabs/SettingsApplicationRegistrationOAuthTab';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type SettingsApplicationRegistrationDetailLayoutProps = {
  registration: ApplicationRegistrationData & ApplicationRegistration;
  parentLink: { children: string; href: string };
  isAdminView?: boolean;
  configurationIssues?: ReactNode;
};

export const SettingsApplicationRegistrationDetailLayout = ({
  registration,
  parentLink,
  isAdminView = false,
  configurationIssues,
}: SettingsApplicationRegistrationDetailLayoutProps) => {
  const { t } = useLingui();
  const tabListId = isAdminView
    ? 'admin-application-registration-detail-tab-list'
    : 'application-registration-detail-tab-list';
  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    tabListId,
  );

  const tabs = [
    { id: 'general', title: t`General`, Icon: IconInfoCircle },
    { id: 'oauth', title: t`OAuth`, Icon: IconKey },
    { id: 'distribution', title: t`Distribution`, Icon: IconWorld },
    {
      id: APPLICATION_REGISTRATION_CONFIG_TAB_ID,
      title: t`Config`,
      Icon: IconSettings,
    },
  ];

  const renderActiveTabContent = () => {
    switch (activeTabId) {
      case APPLICATION_REGISTRATION_CONFIG_TAB_ID:
        return (
          <SettingsApplicationRegistrationConfigTab
            registration={registration}
            isAdminView={isAdminView}
          />
        );
      case 'oauth':
        return (
          <SettingsApplicationRegistrationOAuthTab
            registration={registration}
          />
        );
      case 'distribution':
        return (
          <SettingsApplicationRegistrationDistributionTab
            registration={registration}
            isAdminView={isAdminView}
          />
        );
      case 'general':
      default:
        return (
          <>
            {configurationIssues}
            <SettingsApplicationRegistrationGeneralTab
              registration={registration}
              isAdminView={isAdminView}
            />
          </>
        );
    }
  };

  return (
    <SettingsPageLayout
      title={registration.name}
      icon={
        <Avatar
          shape="square"
          variant="outline"
          size="md"
          src={getAbsoluteImageUrl(registration.logoUrl ?? undefined)}
          name={registration.name}
          colorSeed={registration.name}
        />
      }
      tag={isAdminView ? undefined : <Tag color="gray">{t`Owner`}</Tag>}
      section={isAdminView ? 'admin' : 'workspace'}
      links={[parentLink, { children: registration.name }]}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Application registration`}
          tabs={tabs}
          componentInstanceId={tabListId}
        />
      }
    >
      <SettingsPageContainer>{renderActiveTabContent()}</SettingsPageContainer>
    </SettingsPageLayout>
  );
};
