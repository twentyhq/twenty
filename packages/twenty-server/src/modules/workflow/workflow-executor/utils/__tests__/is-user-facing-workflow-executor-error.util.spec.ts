import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';
import {
  UsageLimitException,
  UsageLimitExceptionCode,
} from 'src/engine/core-modules/usage-limit/exceptions/usage-limit.exception';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { isUserFacingWorkflowExecutorError } from 'src/modules/workflow/workflow-executor/utils/is-user-facing-workflow-executor-error.util';

describe('isUserFacingWorkflowExecutorError', () => {
  it('returns true for an inactive subscription', () => {
    const error = new BillingException(
      'No active subscription',
      BillingExceptionCode.BILLING_SUBSCRIPTION_INACTIVE,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns true for an exhausted usage quota', () => {
    const error = new UsageLimitException(
      'Quota exhausted',
      UsageLimitExceptionCode.QUOTA_EXHAUSTED,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns false for a platform-state billing error the user cannot resolve', () => {
    const error = new BillingException(
      'Subscription not found',
      BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_FOUND,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(false);
  });

  it.each([
    PermissionsExceptionCode.APPLICATION_NOT_AUTHORIZED,
    PermissionsExceptionCode.PERMISSION_FLAG_NOT_GRANTED,
  ])('returns true for an app step refused by the run role: %s', (code) => {
    const error = new PermissionsException('Refused', code);

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns false for other permission errors', () => {
    const error = new PermissionsException(
      'No role',
      PermissionsExceptionCode.NO_ROLE_FOUND_FOR_USER_WORKSPACE,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(false);
  });

  it.each([
    WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
    WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
    WorkflowStepExecutorExceptionCode.STEP_NOT_FOUND,
    WorkflowStepExecutorExceptionCode.FORBIDDEN,
  ])('returns true for user-facing workflow step executor code %s', (code) => {
    const error = new WorkflowStepExecutorException('User error', code);

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns false for internal workflow step executor errors', () => {
    const error = new WorkflowStepExecutorException(
      'Internal error',
      WorkflowStepExecutorExceptionCode.INTERNAL_ERROR,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(false);
  });

  it.each([
    AiExceptionCode.API_KEY_NOT_CONFIGURED,
    AiExceptionCode.INVALID_AGENT_INPUT,
    AiExceptionCode.EVALUATION_MODEL_NOT_FOUND,
    AiExceptionCode.EVALUATION_QUESTION_UNSUPPORTED,
    AiExceptionCode.INVALID_EVALUATION_REQUEST,
  ])('returns true for user-facing AI code %s', (code) => {
    const error = new AiException('Misconfigured step', code);

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns false for an AI failure the user cannot resolve', () => {
    const error = new AiException(
      'Agent execution failed',
      AiExceptionCode.AGENT_EXECUTION_FAILED,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(false);
  });

  it('returns true for a code step pointing at a function it may not run', () => {
    const error = new LogicFunctionException(
      'Forbidden',
      LogicFunctionExceptionCode.LOGIC_FUNCTION_FORBIDDEN,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns true for a code step refused because the workspace is suspended', () => {
    const error = new LogicFunctionException(
      'Workspace is suspended',
      LogicFunctionExceptionCode.LOGIC_FUNCTION_WORKSPACE_SUSPENDED,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(true);
  });

  it('returns false for a logic function failure the user cannot resolve', () => {
    const error = new LogicFunctionException(
      'Not ready',
      LogicFunctionExceptionCode.LOGIC_FUNCTION_NOT_READY,
    );

    expect(isUserFacingWorkflowExecutorError(error)).toBe(false);
  });

  it('returns false for a plain error', () => {
    expect(isUserFacingWorkflowExecutorError(new Error('boom'))).toBe(false);
  });
});
