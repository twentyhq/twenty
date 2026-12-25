import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';

export const isApplicationInCallingApplicationScope = ({
  applicationId,
  ...callerOperation
}: ApplicationCallerOperation & {
  applicationId: string | null | undefined;
}): boolean => {
  const callingApplicationScope = getCallingApplicationScope(callerOperation);

  return (
    callingApplicationScope.type === 'all' ||
    callingApplicationScope.applicationId === applicationId
  );
};
