import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import type { DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { type PostApprovalLogicFunctionConfig } from '@/sdk/define/logic-functions/post-approval-logic-function-config';

export const definePostApprovalLogicFunction: DefineEntity<
  PostApprovalLogicFunctionConfig
> = (config) => {
  const errors = [];

  if (!config.universalIdentifier) {
    errors.push('Post approval logic function must have a universalIdentifier');
  }

  if (!config.handler) {
    errors.push('Post approval logic function must have a handler');
  }

  if (typeof config.handler !== 'function') {
    errors.push('Post approval logic function handler must be a function');
  }

  return createValidationResult({
    config,
    errors,
  });
};
