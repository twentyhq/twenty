import { isNonEmptyArray } from '@sniptt/guards';

import { type LambdaVpcConfig } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';

export const buildLambdaVpcConfig = ({
  subnetIds,
  securityGroupIds,
}: {
  subnetIds: string[];
  securityGroupIds: string[];
}): LambdaVpcConfig | undefined =>
  isNonEmptyArray(subnetIds) && isNonEmptyArray(securityGroupIds)
    ? { subnetIds, securityGroupIds }
    : undefined;
