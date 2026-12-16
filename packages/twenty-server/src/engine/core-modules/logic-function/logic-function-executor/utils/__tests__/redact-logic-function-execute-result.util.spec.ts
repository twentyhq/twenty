import { type LogicFunctionExecuteResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { redactLogicFunctionExecuteResult } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-logic-function-execute-result.util';

const SECRET_VALUE = 'recall-api-key-123';

describe('redactLogicFunctionExecuteResult', () => {
  it('redacts secret values from the logs and the error, and keeps the data', () => {
    expect(
      redactLogicFunctionExecuteResult({
        result: {
          data: { echoed: SECRET_VALUE },
          duration: 12,
          billedDurationMs: 12,
          logs: `calling Recall with ${SECRET_VALUE}`,
          status: LogicFunctionExecutionStatus.ERROR,
          error: {
            errorType: `RecallError ${SECRET_VALUE}`,
            errorMessage: `Recall rejected ${SECRET_VALUE}`,
            stackTrace: [`at request (${SECRET_VALUE})`, 'at handler'],
          },
        },
        secretValues: [SECRET_VALUE],
      }),
    ).toEqual({
      data: { echoed: SECRET_VALUE },
      duration: 12,
      billedDurationMs: 12,
      logs: 'calling Recall with [REDACTED]',
      status: LogicFunctionExecutionStatus.ERROR,
      error: {
        errorType: 'RecallError [REDACTED]',
        errorMessage: 'Recall rejected [REDACTED]',
        stackTrace: ['at request ([REDACTED])', 'at handler'],
      },
    });
  });

  it('redacts a stack trace given as a single string', () => {
    const { error } = redactLogicFunctionExecuteResult({
      result: {
        data: null,
        duration: 1,
        billedDurationMs: 1,
        logs: '',
        status: LogicFunctionExecutionStatus.ERROR,
        error: {
          errorType: 'Error',
          errorMessage: 'failed',
          stackTrace: `Error: failed\n    at ${SECRET_VALUE}`,
        },
      },
      secretValues: [SECRET_VALUE],
    });

    expect(error?.stackTrace).toBe('Error: failed\n    at [REDACTED]');
  });

  it('leaves an error without a stack trace as it is', () => {
    const result = {
      data: null,
      duration: 1,
      billedDurationMs: 1,
      logs: '',
      status: LogicFunctionExecutionStatus.ERROR,
      error: {
        errorType: 'Runtime.ExitError',
        errorMessage: `Out of memory near ${SECRET_VALUE}`,
      },
    } as unknown as LogicFunctionExecuteResult;

    expect(
      redactLogicFunctionExecuteResult({
        result,
        secretValues: [SECRET_VALUE],
      }).error,
    ).toEqual({
      errorType: 'Runtime.ExitError',
      errorMessage: 'Out of memory near [REDACTED]',
    });
  });

  it('keeps the error type when the output is withheld, so a retryable error is still retried', () => {
    const { logs, error } = redactLogicFunctionExecuteResult({
      result: {
        data: null,
        duration: 12,
        billedDurationMs: 12,
        logs: `calling Recall with ${SECRET_VALUE}`,
        status: LogicFunctionExecutionStatus.ERROR,
        error: {
          errorType: 'RetryableLogicFunctionError',
          errorMessage: `Recall rejected ${SECRET_VALUE}`,
          stackTrace: [`at request (${SECRET_VALUE})`],
        },
      },
      secretValues: null,
    });

    expect(logs).toBe('[REDACTED]');
    expect(error).toEqual({
      errorType: 'RetryableLogicFunctionError',
      errorMessage: '[REDACTED]',
      stackTrace: ['[REDACTED]'],
    });
  });

  it('caps each error cause after redacting it, so a secret at the cap is still redacted', () => {
    const causeBeforeSecret = `Error: ${'x'.repeat(490)}`;
    const { error } = redactLogicFunctionExecuteResult({
      result: {
        data: null,
        duration: 12,
        billedDurationMs: 12,
        logs: '',
        status: LogicFunctionExecutionStatus.ERROR,
        error: {
          errorType: 'TypeError',
          errorMessage: `fetch failed; caused by ${causeBeforeSecret}${SECRET_VALUE}`,
          stackTrace: [],
        },
      },
      secretValues: [SECRET_VALUE],
    });

    expect(error?.errorMessage).toBe(
      `fetch failed; caused by ${`${causeBeforeSecret}[REDACTED]`.slice(0, 500)}`,
    );
    expect(error?.errorMessage).not.toContain(SECRET_VALUE.slice(0, 3));
  });
});
