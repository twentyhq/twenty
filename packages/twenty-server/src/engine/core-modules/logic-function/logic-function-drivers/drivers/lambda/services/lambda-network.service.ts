import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  type LambdaEgressProxyConfig,
  type LambdaVpcConfig,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { buildEgressProxyUrl } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-egress-proxy-url.util';
import { importEgressProxyTokenKey } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/import-egress-proxy-token-key.util';
import { type ProxiedOutboundHosts } from 'src/engine/core-modules/logic-function/logic-function-drivers/types/proxied-outbound-hosts.type';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class LambdaNetworkService {
  private readonly logger = new Logger(LambdaNetworkService.name);
  private egressProxyTokenPrivateKey:
    | { key: string; cryptoKey: Promise<CryptoKey> }
    | undefined;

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

  getEgressProxyConfig(): LambdaEgressProxyConfig | undefined {
    const url = this.twentyConfigService.get('LOGIC_FUNCTION_EGRESS_PROXY_URL');
    const tokenPrivateKey = this.twentyConfigService.get(
      'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
    );

    return isNonEmptyString(url) && isNonEmptyString(tokenPrivateKey)
      ? { url, tokenPrivateKey }
      : undefined;
  }

  async getEgressProxyUrl(claims: {
    workspaceId: string;
    logicFunctionId: string;
    allowedOutboundHosts: ProxiedOutboundHosts;
    timeoutMs: number;
  }): Promise<string | undefined> {
    const egressProxyConfig = this.getEgressProxyConfig();

    if (!isDefined(egressProxyConfig)) {
      return undefined;
    }

    return buildEgressProxyUrl({
      egressProxyUrl: egressProxyConfig.url,
      tokenPrivateKey: await this.getEgressProxyTokenPrivateKey(
        egressProxyConfig.tokenPrivateKey,
      ),
      ...claims,
    });
  }

  private getEgressProxyTokenPrivateKey(key: string): Promise<CryptoKey> {
    if (this.egressProxyTokenPrivateKey?.key !== key) {
      const cryptoKey = importEgressProxyTokenKey({ key, usage: 'sign' });

      cryptoKey.catch((error: unknown) =>
        this.logger.error(
          'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY is not a valid Ed25519 private key',
          error,
        ),
      );
      this.egressProxyTokenPrivateKey = { key, cryptoKey };
    }

    return this.egressProxyTokenPrivateKey.cryptoKey;
  }
}
