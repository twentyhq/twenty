import { redactError } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-error.util';

const SECRET_VALUE = 'recall-api-key-123';

class ProviderError extends Error {}

describe('redactError', () => {
  it('redacts the message and stack and keeps the error class', () => {
    const error = new ProviderError(`Recall rejected ${SECRET_VALUE}`);

    const redactedError = redactError({ error, secretValues: [SECRET_VALUE] });

    expect(redactedError).toBeInstanceOf(ProviderError);
    expect(redactedError.message).toBe('Recall rejected [REDACTED]');
    expect(redactedError.stack).not.toContain(SECRET_VALUE);
  });

  it('turns a thrown value that is not an error into a redacted error', () => {
    expect(
      redactError({
        error: `failed with ${SECRET_VALUE}`,
        secretValues: [SECRET_VALUE],
      }).message,
    ).toBe('failed with [REDACTED]');
  });
});
