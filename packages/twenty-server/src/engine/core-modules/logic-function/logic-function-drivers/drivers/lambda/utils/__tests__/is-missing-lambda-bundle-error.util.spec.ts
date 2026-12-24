import { isMissingLambdaBundleError } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-missing-lambda-bundle-error.util';

const BUNDLE_PATH = `functions/${'a'.repeat(32)}.mjs`;

const MISSING_BUNDLE_ERROR = {
  errorType: 'LogicFunctionBundleNotInstalledError',
  errorMessage: `Logic function bundle is not installed: ${BUNDLE_PATH}`,
};

describe('isMissingLambdaBundleError', () => {
  it('recognizes the error the executor raises for the requested bundle', () => {
    expect(
      isMissingLambdaBundleError({
        error: MISSING_BUNDLE_ERROR,
        bundlePath: BUNDLE_PATH,
      }),
    ).toBe(true);
  });

  it.each([
    ['another error', { ...MISSING_BUNDLE_ERROR, errorType: 'Error' }],
    ['another bundle', { ...MISSING_BUNDLE_ERROR, errorMessage: 'other' }],
    ['no error', null],
  ])('ignores %s', (_, error) => {
    expect(isMissingLambdaBundleError({ error, bundlePath: BUNDLE_PATH })).toBe(
      false,
    );
  });
});
