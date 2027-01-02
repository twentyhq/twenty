import { SettingsApplicationContentItemPageLayout } from '~/pages/settings/applications/components/SettingsApplicationContentItemPageLayout';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useQuery } from '@apollo/client/react';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconEye, IconSettings } from 'twenty-ui/icon';
import { FindOneApplicationDocument } from '~/generated-metadata/graphql';
import { SettingsApplicationFrontComponentPreviewTab } from '~/pages/settings/applications/tabs/SettingsApplicationFrontComponentPreviewTab';
import { SettingsApplicationFrontComponentSettingsTab } from '~/pages/settings/applications/tabs/SettingsApplicationFrontComponentSettingsTab';
import { useLingui } from '@lingui/react/macro';

const FRONT_COMPONENT_DETAIL_ID = 'application-front-component-detail';

export const SettingsApplicationFrontComponentDetail = () => {
  const { t } = useLingui();
  const { applicationId = '', frontComponentId = '' } = useParams<{
    applicationId: string;
    frontComponentId: string;
  }>();

  const { data, loading } = useQuery(FindOneApplicationDocument, {
    variables: { id: applicationId },
    skip: !applicationId,
  });

  const application = data?.findOneApplication;
  const frontComponent = application?.frontComponents?.find(
    (fc) => fc.id === frontComponentId,
  );

  const instanceId = `${FRONT_COMPONENT_DETAIL_ID}-${frontComponentId}`;
  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    instanceId,
  );

  const tabs = [
    { id: 'preview', title: t`Preview`, Icon: IconEye },
    { id: 'settings', title: t`Settings`, Icon: IconSettings },
  ];

  const renderActiveTabContent = () => {
    if (!isDefined(frontComponent)) {
      return <SettingsSectionSkeletonLoader />;
    }

    const resolvedTabId = activeTabId ?? 'preview';

    switch (resolvedTabId) {
      case 'preview':
        return (
          <SettingsApplicationFrontComponentPreviewTab
            frontComponentId={frontComponent.id}
            isHeadless={frontComponent.isHeadless}
          />
        );
      case 'settings':
        return (
          <SettingsApplicationFrontComponentSettingsTab
            frontComponent={frontComponent}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SettingsApplicationContentItemPageLayout
      applicationId={applicationId}
      applicationName={application?.name}
      categoryLabel={t`Front components`}
      title={frontComponent?.name ?? t`Front component`}
      itemName={frontComponent?.name}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Front component details`}
          tabs={tabs}
          componentInstanceId={instanceId}
        />
      }
    >
      {loading ? <SettingsSectionSkeletonLoader /> : renderActiveTabContent()}
    </SettingsApplicationContentItemPageLayout>
  );
};
