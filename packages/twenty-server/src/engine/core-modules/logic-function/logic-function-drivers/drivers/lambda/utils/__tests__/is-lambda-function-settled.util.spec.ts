import { type LastUpdateStatus, type State } from '@aws-sdk/client-lambda';

import { isLambdaFunctionSettled } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/is-lambda-function-settled.util';

describe('isLambdaFunctionSettled', () => {
  it.each<[State, LastUpdateStatus | undefined, boolean]>([
    ['Active', 'Successful', true],
    ['Active', undefined, true],
    ['Active', 'InProgress', false],
    ['Active', 'Failed', false],
    ['Pending', 'Successful', false],
    ['Inactive', 'Successful', false],
    ['Failed', 'Successful', false],
  ])(
    'with state %s and last update %s is settled: %s',
    (state, lastUpdateStatus, isSettled) => {
      expect(
        isLambdaFunctionSettled({
          State: state,
          LastUpdateStatus: lastUpdateStatus,
        }),
      ).toBe(isSettled);
    },
  );

  it('is not settled without a configuration', () => {
    expect(isLambdaFunctionSettled(undefined)).toBe(false);
  });
});
