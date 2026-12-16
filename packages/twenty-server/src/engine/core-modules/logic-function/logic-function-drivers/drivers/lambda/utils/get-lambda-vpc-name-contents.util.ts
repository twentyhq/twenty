import { isDefined } from 'twenty-shared/utils';

import { type LambdaVpcConfig } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';

// System Lambdas are never updated, so where they run must be part of their name.
export const getLambdaVpcNameContents = (
  vpcConfig: LambdaVpcConfig | undefined,
): string[] =>
  isDefined(vpcConfig)
    ? [
        'vpc',
        [...vpcConfig.subnetIds].sort().join(','),
        [...vpcConfig.securityGroupIds].sort().join(','),
      ]
    : [];
