import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { CustomException } from 'src/utils/custom-exception';

export enum WorkflowVersionStepExceptionCode {
  INVALID_REQUEST = 'INVALID_REQUEST',
  NOT_FOUND = 'NOT_FOUND',
  CODE_STEP_FAILURE = 'CODE_STEP_FAILURE',
  AI_AGENT_STEP_FAILURE = 'AI_AGENT_STEP_FAILURE',
  PERMISSION_FLAG_NOT_GRANTED = 'PERMISSION_FLAG_NOT_GRANTED',
  APPLICATION_NOT_AUTHORIZED = 'APPLICATION_NOT_AUTHORIZED',
}

const getWorkflowVersionStepExceptionUserFriendlyMessage = (
  code: WorkflowVersionStepExceptionCode,
) => {
  switch (code) {
    case WorkflowVersionStepExceptionCode.INVALID_REQUEST:
      return msg`Invalid workflow step request.`;
    case WorkflowVersionStepExceptionCode.NOT_FOUND:
      return msg`Workflow step not found.`;
    case WorkflowVersionStepExceptionCode.CODE_STEP_FAILURE:
      return msg`Code step execution failed.`;
    case WorkflowVersionStepExceptionCode.AI_AGENT_STEP_FAILURE:
      return msg`Agent step execution failed.`;
    case WorkflowVersionStepExceptionCode.PERMISSION_FLAG_NOT_GRANTED:
      return msg`Your role does not grant the permissions this step requires.`;
    case WorkflowVersionStepExceptionCode.APPLICATION_NOT_AUTHORIZED:
      return msg`Your role does not give access to the app this step uses.`;
    default:
      assertUnreachable(code);
  }
};

export class WorkflowVersionStepException extends CustomException<WorkflowVersionStepExceptionCode> {
  constructor(
    message: string,
    code: WorkflowVersionStepExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ??
        getWorkflowVersionStepExceptionUserFriendlyMessage(code),
    });
  }
}
