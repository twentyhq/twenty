import { Injectable } from '@nestjs/common';

import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import {
  type LambdaDriverOptions,
  type LambdaVpcConfig,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class LambdaNetworkConfigService {
  constructor(private readonly twentyConfigService: TwentyConfigService) {}

  getVpcConfig(): LambdaVpcConfig | undefined {
    const subnetIds = this.twentyConfigService.get(
      'LOGIC_FUNCTION_LAMBDA_SUBNET_IDS',
    );
    const securityGroupIds = this.twentyConfigService.get(
      'LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS',
    );

    return isNonEmptyArray(subnetIds) && isNonEmptyArray(securityGroupIds)
      ? { subnetIds, securityGroupIds }
      : undefined;
  }

  getEgressProxyConfig(): LambdaDriverOptions['egressProxyConfig'] {
    const url = this.twentyConfigService.get('LOGIC_FUNCTION_EGRESS_PROXY_URL');
    const tokenPrivateKey = this.twentyConfigService.get(
      'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
    );

    return isNonEmptyString(url) && isNonEmptyString(tokenPrivateKey)
      ? { url, tokenPrivateKey }
      : undefined;
  }
}
