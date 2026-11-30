import { type FrontComponentToolCallApprovalResponse } from 'twenty-sdk/front-component';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

export const isFrontComponentToolCallApprovalResponse = (
  response: unknown,
): response is FrontComponentToolCallApprovalResponse => {
  if (!isPlainObject(response)) {
    return false;
  }

  if (response.decision === 'reject') {
    return true;
  }

  return (
    response.decision === 'approve' &&
    (!isDefined(response.arguments) || isPlainObject(response.arguments))
  );
};
