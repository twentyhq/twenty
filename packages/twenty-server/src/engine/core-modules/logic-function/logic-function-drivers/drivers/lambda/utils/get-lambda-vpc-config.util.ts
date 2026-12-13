import { isNonEmptyArray } from '@sniptt/guards';

import { type LambdaVpcConfig } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export const getLambdaVpcConfig = (
  twentyConfigService: TwentyConfigService,
): LambdaVpcConfig | undefined => {
  const subnetIds = twentyConfigService.get('LOGIC_FUNCTION_LAMBDA_SUBNET_IDS');
  const securityGroupIds = twentyConfigService.get(
    'LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS',
  );

  return isNonEmptyArray(subnetIds) && isNonEmptyArray(securityGroupIds)
    ? { subnetIds, securityGroupIds }
    : undefined;
};
