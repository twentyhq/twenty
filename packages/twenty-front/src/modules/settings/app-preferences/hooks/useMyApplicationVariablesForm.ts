import { refetchActiveQueries } from '@/apollo/utils/refetchActiveQueries';
import { MY_APPLICATION_HEALTH_CHECK_RUNNER } from '@/settings/app-preferences/constants/MyApplicationHealthCheckRunner';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { useApplicationVariablesDraft } from '@/settings/applications/hooks/useApplicationVariablesDraft';
import { useSaveApplicationVariablesAndRecheckHealth } from '@/settings/applications/hooks/useSaveApplicationVariablesAndRecheckHealth';
import { useApolloClient, useMutation } from '@apollo/client/react';
import {
  ApplicationVariableScope,
  MyApplicationPreferencesDocument,
  UpdateMyUserApplicationVariableDocument,
} from '~/generated-metadata/graphql';

export const useMyApplicationVariablesForm = ({
  application,
  variables,
}: Pick<ApplicationWithPreferences, 'application' | 'variables'>) => {
  const apolloClient = useApolloClient();
  const [updateMyUserApplicationVariable] = useMutation(
    UpdateMyUserApplicationVariableDocument,
  );

  const applicationVariablesDraft = useApplicationVariablesDraft({
    applicationId: application.id,
    scope: ApplicationVariableScope.USER,
    applicationVariables: variables,
    updateApplicationVariable: ({ key, value }) =>
      updateMyUserApplicationVariable({
        variables: {
          applicationUniversalIdentifier: application.universalIdentifier,
          key,
          value,
        },
      }),
    refetchApplicationVariables: () =>
      refetchActiveQueries(apolloClient, [MyApplicationPreferencesDocument]),
  });

  const { saveApplicationVariablesAndRecheckHealth } =
    useSaveApplicationVariablesAndRecheckHealth({
      applicationId: application.id,
      runner: MY_APPLICATION_HEALTH_CHECK_RUNNER,
      saveApplicationVariables:
        applicationVariablesDraft.saveApplicationVariables,
    });

  return {
    ...applicationVariablesDraft,
    saveApplicationVariablesAndRecheckHealth,
  };
};
