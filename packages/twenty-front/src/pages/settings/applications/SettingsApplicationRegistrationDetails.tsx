import { SettingsApplicationRegistrationDetailLayout } from '~/pages/settings/applications/components/SettingsApplicationRegistrationDetailLayout';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { useRefetchOnApplicationRegistrationChange } from '@/applications/hooks/useRefetchOnApplicationRegistrationChange';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { useQuery } from '@apollo/client/react';
import { useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { FindOneApplicationRegistrationDocument } from '~/generated-metadata/graphql';
import { useLingui } from '@lingui/react/macro';

export const SettingsApplicationRegistrationDetails = () => {
  const { t } = useLingui();

  const { applicationRegistrationId = '' } = useParams<{
    applicationRegistrationId: string;
  }>();

  const { data, loading, refetch } = useQuery(
    FindOneApplicationRegistrationDocument,
    {
      variables: { id: applicationRegistrationId },
      skip: !applicationRegistrationId,
    },
  );

  useRefetchOnApplicationRegistrationChange({
    applicationRegistrationId,
    refetch,
  });

  const registration = data?.findOneApplicationRegistration;

  if (loading) {
    return <SettingsSkeletonLoader />;
  }

  if (!isDefined(registration)) {
    return null;
  }

  return (
    <SettingsApplicationRegistrationDetailLayout
      registration={registration}
      parentLink={{
        children: t(SETTINGS_DEVELOPERS_PAGE.label),
        href: getSettingsPath(
          SettingsPath.Developers,
          undefined,
          undefined,
          SETTINGS_DEVELOPERS_TABS.TABS_IDS.APPS,
        ),
      }}
    />
  );
};
