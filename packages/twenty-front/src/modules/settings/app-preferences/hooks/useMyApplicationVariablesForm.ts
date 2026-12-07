import { MY_APPLICATION_HEALTH_CHECK_RUNNER } from '@/settings/app-preferences/constants/MyApplicationHealthCheckRunner';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { useApplicationVariablesDraft } from '@/settings/applications/hooks/useApplicationVariablesDraft';
import { useSaveApplicationVariablesAndRecheckHealth } from '@/settings/applications/hooks/useSaveApplicationVariablesAndRecheckHealth';
import { useMutation } from '@apollo/client/react';
import {
  ApplicationVariableScope,
  UpdateMyUserApplicationVariableDocument,
} from '~/generated-metadata/graphql';

export const useMyApplicationVariablesForm = ({
  applicationWithPreferences: { application, variables },
  refetchApplicationsWithPreferences,
}: {
  applicationWithPreferences: Pick<
    ApplicationWithPreferences,
    'application' | 'variables'
  >;
  refetchApplicationsWithPreferences: () => Promise<unknown>;
}) => {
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
    refetchApplicationVariables: refetchApplicationsWithPreferences,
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
