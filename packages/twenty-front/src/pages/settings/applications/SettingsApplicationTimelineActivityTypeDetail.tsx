import { SettingsApplicationContentItemPageLayout } from '~/pages/settings/applications/components/SettingsApplicationContentItemPageLayout';
import { isWorkspaceCustomApplication } from '@/applications/utils/isWorkspaceCustomApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useQuery } from '@apollo/client/react';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { FindOneApplicationDocument } from '~/generated-metadata/graphql';
import { useApplicationTimelineActivityTypes } from '~/pages/settings/applications/hooks/useApplicationTimelineActivityTypes';
import { SettingsApplicationTimelineActivityTypeSettingsTab } from '~/pages/settings/applications/tabs/SettingsApplicationTimelineActivityTypeSettingsTab';
import { useLingui } from '@lingui/react/macro';

export const SettingsApplicationTimelineActivityTypeDetail = () => {
  const { t } = useLingui();
  const { applicationId = '', timelineActivityTypeId = '' } = useParams<{
    applicationId: string;
    timelineActivityTypeId: string;
  }>();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { data, loading: applicationLoading } = useQuery(
    FindOneApplicationDocument,
    {
      variables: { id: applicationId },
      skip: !applicationId,
    },
  );
  const {
    timelineActivityTypes,
    loading: timelineActivityTypesLoading,
    isMutating,
    resetTimelineActivityTypeToDefault,
    setTimelineActivityTypeIsActive,
  } = useApplicationTimelineActivityTypes(applicationId);

  const application = data?.findOneApplication;
  const timelineActivityType = timelineActivityTypes.find(
    ({ id }) => id === timelineActivityTypeId,
  );
  const canReset =
    isDefined(currentWorkspace?.workspaceCustomApplication?.id) &&
    !isWorkspaceCustomApplication({ id: applicationId }, currentWorkspace);

  return (
    <SettingsApplicationContentItemPageLayout
      applicationId={applicationId}
      applicationName={application?.name}
      categoryLabel={t`Timeline activity types`}
      title={timelineActivityType?.label ?? t`Timeline activity type`}
      itemName={timelineActivityType?.label}
    >
      {applicationLoading ||
      timelineActivityTypesLoading ||
      !isDefined(timelineActivityType) ? (
        <SettingsSectionSkeletonLoader />
      ) : (
        <SettingsApplicationTimelineActivityTypeSettingsTab
          timelineActivityType={timelineActivityType}
          canReset={canReset}
          disabled={isMutating}
          onIsActiveChange={(isActive) =>
            setTimelineActivityTypeIsActive({
              id: timelineActivityType.id,
              isActive,
            })
          }
          onReset={() =>
            resetTimelineActivityTypeToDefault(timelineActivityType.id)
          }
        />
      )}
    </SettingsApplicationContentItemPageLayout>
  );
};
