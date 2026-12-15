import { isLambdaRequestTimeout } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-request-timeout.util';

const buildError = (name: string) =>
  Object.assign(new Error('Request aborted'), { name });

describe('isLambdaRequestTimeout', () => {
  it('detects a request aborted by its timeout signal', () => {
    const abortSignal = AbortSignal.abort();

    expect(isLambdaRequestTimeout(buildError('AbortError'), abortSignal)).toBe(
      true,
    );
    expect(
      isLambdaRequestTimeout(buildError('TimeoutError'), abortSignal),
    ).toBe(true);
  });

  it('ignores errors while the signal has not fired', () => {
    expect(
      isLambdaRequestTimeout(
        buildError('AbortError'),
        new AbortController().signal,
      ),
    ).toBe(false);
  });

  it('ignores other errors after the signal fired', () => {
    expect(
      isLambdaRequestTimeout(
        buildError('ResourceNotFoundException'),
        AbortSignal.abort(),
      ),
    ).toBe(false);
  });
});
