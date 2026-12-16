import { removeLogicFunctionErrorCauses } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/remove-logic-function-error-causes.util';

describe('removeLogicFunctionErrorCauses', () => {
  it.each([
    [
      'fetch failed; caused by Error [ECONNREFUSED]: connect ECONNREFUSED 10.0.0.1:443',
      'fetch failed',
    ],
    ['Invalid input', 'Invalid input'],
  ])('reduces %p to %p', (errorMessage, expectedErrorMessage) => {
    expect(removeLogicFunctionErrorCauses(errorMessage)).toBe(
      expectedErrorMessage,
    );
  });
});
