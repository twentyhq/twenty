import { getLambdaFunctionCacheKey } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-function-cache-key.util';

describe('getLambdaFunctionCacheKey', () => {
  const lambdaRoleArn = 'arn:aws:iam::111111111111:role/twenty-lambda';

  it('names the account and region the function lives in', () => {
    expect(
      getLambdaFunctionCacheKey({
        lambdaRoleArn,
        region: 'eu-west-3',
        functionName: 'function-id',
      }),
    ).toBe('lambda-function:111111111111:eu-west-3:function-id');
  });

  it.each([
    ['account', 'arn:aws:iam::222222222222:role/twenty-lambda', 'eu-west-3'],
    ['region', lambdaRoleArn, 'eu-central-1'],
  ])(
    'gives a function of the same name in another %s its own key',
    (_, otherLambdaRoleArn, otherRegion) => {
      expect(
        getLambdaFunctionCacheKey({
          lambdaRoleArn: otherLambdaRoleArn,
          region: otherRegion,
          functionName: 'function-id',
        }),
      ).not.toBe(
        getLambdaFunctionCacheKey({
          lambdaRoleArn,
          region: 'eu-west-3',
          functionName: 'function-id',
        }),
      );
    },
  );
});
