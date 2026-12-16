import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import type { DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { type PermissionsApprovalLogicFunctionConfig } from '@/sdk/define/logic-functions/permissions-approval-logic-function-config';

export const definePermissionsApprovalLogicFunction: DefineEntity<
  PermissionsApprovalLogicFunctionConfig
> = (config) => {
  const errors = [];

  if (!config.universalIdentifier) {
    errors.push(
      'Permissions approval logic function must have a universalIdentifier',
    );
  }

  if (!config.handler) {
    errors.push('Permissions approval logic function must have a handler');
  }

  if (typeof config.handler !== 'function') {
    errors.push(
      'Permissions approval logic function handler must be a function',
    );
  }

  return createValidationResult({
    config,
    errors,
  });
};
