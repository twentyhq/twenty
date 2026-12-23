import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type CallingApplicationScope } from 'src/engine/core-modules/application/types/calling-application-scope.type';
import { getScopedCallingApplication } from 'src/engine/core-modules/application/utils/get-scoped-calling-application.util';
import { isWorkspaceCustomApplication } from 'src/engine/core-modules/application/utils/is-workspace-custom-application.util';

// Sessions and API keys are not scoped by an application token, and neither is
// the workspace custom application when it reads or triggers. Any other caller
// is scoped to its own application. Role authorization comes on top, see
// ApplicationAccessService.resolveReachableApplications.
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
