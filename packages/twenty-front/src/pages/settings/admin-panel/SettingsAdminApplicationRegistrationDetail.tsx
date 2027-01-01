import { SettingsApplicationRegistrationDetailLayout } from '~/pages/settings/applications/components/SettingsApplicationRegistrationDetailLayout';
import { useParams } from 'react-router-dom';
import { useQuery } from '@apollo/client/react';
import { FindOneAdminApplicationRegistrationDocument } from '~/generated-admin/graphql';
import { isDefined } from 'twenty-shared/utils';
import { useLingui } from '@lingui/react/macro';
import { useApolloAdminClient } from '@/settings/admin-panel/apollo/hooks/useApolloAdminClient';
import { APPLICATION_REGISTRATION_ADMIN_PATH } from '@/settings/admin-panel/apps/constants/ApplicationRegistrationAdminPath';
import { SettingsAdminApplicationRegistrationConfigurationIssues } from '~/pages/settings/admin-panel/SettingsAdminApplicationRegistrationConfigurationIssues';

export const SettingsAdminApplicationRegistrationDetail = () => {
  const { t } = useLingui();
  const apolloAdminClient = useApolloAdminClient();

  const { applicationRegistrationId = '' } = useParams<{
    applicationRegistrationId: string;
  }>();

  const { data } = useQuery(FindOneAdminApplicationRegistrationDocument, {
    client: apolloAdminClient,
    variables: { id: applicationRegistrationId },
    skip: !applicationRegistrationId,
  });

  const registration = data?.findOneAdminApplicationRegistration;

  if (!isDefined(registration)) {
    return null;
  }

  return (
    <SettingsApplicationRegistrationDetailLayout
      registration={registration}
      parentLink={{
        children: t`Admin Panel - Apps`,
        href: APPLICATION_REGISTRATION_ADMIN_PATH,
      }}
      isAdminView
      configurationIssues={
        <SettingsAdminApplicationRegistrationConfigurationIssues
          registration={registration}
        />
      }
    />
  );
};
