import { isNonEmptyString } from '@sniptt/guards';
import { SettingsApplicationContentItemPageLayout } from '~/pages/settings/applications/components/SettingsApplicationContentItemPageLayout';
import { SettingsApplicationDetailRowsSection } from '~/pages/settings/applications/components/SettingsApplicationDetailRowsSection';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { useQuery } from '@apollo/client/react';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { FindOneApplicationDocument } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const SettingsApplicationCommandMenuItemDetail = () => {
  const { t } = useLingui();
  const { applicationId = '', commandMenuItemId = '' } = useParams<{
    applicationId: string;
    commandMenuItemId: string;
  }>();

  const { data, loading } = useQuery(FindOneApplicationDocument, {
    variables: { id: applicationId },
    skip: !applicationId,
  });

  const application = data?.findOneApplication;
  const commandMenuItem = application?.commandMenuItems?.find(
    (item) => item.id === commandMenuItemId,
  );

  const frontComponent = commandMenuItem?.frontComponentId
    ? application?.frontComponents?.find(
        (fc) => fc.id === commandMenuItem.frontComponentId,
      )
    : undefined;

  return (
    <SettingsApplicationContentItemPageLayout
      applicationId={applicationId}
      applicationName={application?.name}
      categoryLabel={t`Command menu items`}
      title={commandMenuItem?.label ?? t`Command menu item`}
      itemName={commandMenuItem?.label}
    >
      {loading || !isDefined(commandMenuItem) ? (
        <SettingsSectionSkeletonLoader />
      ) : (
        <SettingsApplicationDetailRowsSection
          description={t`Configuration of this command menu item`}
          tableSectionTitle={t`Command menu item`}
          rows={[
            { label: t`Label`, value: commandMenuItem.label },
            {
              label: t`Short label`,
              value: commandMenuItem.shortLabel ?? t`Not set`,
            },
            {
              label: t`Icon`,
              value: commandMenuItem.icon || t`Not set`,
              isMonospace: isNonEmptyString(commandMenuItem.icon),
            },
            {
              label: t`Pinned`,
              value: commandMenuItem.isPinned ? t`Yes` : t`No`,
            },
            {
              label: t`Availability`,
              value: commandMenuItem.availabilityType,
              isMonospace: true,
            },
            {
              label: t`Conditional availability`,
              value:
                commandMenuItem.conditionalAvailabilityExpression || t`Not set`,
              isMonospace: isNonEmptyString(
                commandMenuItem.conditionalAvailabilityExpression,
              ),
            },
            {
              label: t`Front component`,
              value: frontComponent?.name || t`Not set`,
              isMonospace: isNonEmptyString(frontComponent?.name),
            },
            {
              label: t`Universal identifier`,
              value: commandMenuItem.universalIdentifier ?? t`Not set`,
              isMonospace: true,
            },
            {
              label: t`Created`,
              value: new Date(commandMenuItem.createdAt).toLocaleString(),
            },
            {
              label: t`Updated`,
              value: new Date(commandMenuItem.updatedAt).toLocaleString(),
            },
          ]}
        />
      )}
    </SettingsApplicationContentItemPageLayout>
  );
};
