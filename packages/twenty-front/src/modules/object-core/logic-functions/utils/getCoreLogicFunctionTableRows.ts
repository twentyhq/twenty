import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';

export const getCoreLogicFunctionTableRows = ({
  logicFunctions,
  currentWorkspace,
}: {
  logicFunctions: Omit<CoreLogicFunctionTableRow, 'applicationName'>[];
  currentWorkspace: Pick<
    CurrentWorkspace,
    'installedApplications' | 'workspaceCustomApplication'
  > | null;
}): CoreLogicFunctionTableRow[] => {
  const applicationNameById = new Map(
    currentWorkspace?.installedApplications.map((application) => [
      application.id,
      getApplicationDisplayName({ application, currentWorkspace }),
    ]),
  );

  return logicFunctions.map((logicFunction) => ({
    ...logicFunction,
    applicationName:
      applicationNameById.get(logicFunction.applicationId ?? '') ?? '',
  }));
};
