import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type CallingApplicationScope } from 'src/engine/core-modules/application/types/calling-application-scope.type';
import { getScopedCallingApplication } from 'src/engine/core-modules/application/utils/get-scoped-calling-application.util';
import { isWorkspaceCustomApplication } from 'src/engine/core-modules/application/utils/is-workspace-custom-application.util';

// token scope only: ApplicationAccessService.resolveReachableApplications narrows it by role
export const getCallingApplicationScope = ({
  callingApplication,
  operation,
  workspaceCustomApplicationId,
}: ApplicationCallerOperation): CallingApplicationScope => {
  const scopedCallingApplication =
    getScopedCallingApplication(callingApplication);

  if (!isDefined(scopedCallingApplication)) {
    return { type: 'all' };
  }

  const ownApplication: CallingApplicationScope = {
    type: 'own',
    applicationId: scopedCallingApplication.id,
  };

  switch (operation) {
    case 'read':
    case 'trigger':
      return isWorkspaceCustomApplication({
        application: scopedCallingApplication,
        workspaceCustomApplicationId,
      })
        ? { type: 'all' }
        : ownApplication;
    case 'manage':
      return ownApplication;
    default:
      return assertUnreachable(operation);
  }
};
