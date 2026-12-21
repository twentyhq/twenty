import { Injectable } from '@nestjs/common';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { AwsLambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/drivers/aws-lambda-sandbox.driver';
import { DisabledLambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/drivers/disabled-lambda-sandbox.driver';
import { LocalLambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/drivers/local-lambda-sandbox.driver';
import { type LambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-driver.type';
import { LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { getLambdaConnectionOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-connection-options.util';
import { LogicFunctionDriverType } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { DriverFactoryBase } from 'src/engine/core-modules/twenty-config/dynamic-factory.base';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

@Injectable()
export class LambdaSandboxDriverFactory extends DriverFactoryBase<LambdaSandboxDriver> {
  constructor(
    twentyConfigService: TwentyConfigService,
    configGroupHashService: ConfigGroupHashService,
    private readonly cacheLockService: CacheLockService,
    @InjectCacheStorage(CacheStorageNamespace.ModuleApplications)
    private readonly cacheStorageService: CacheStorageService,
    private readonly lambdaNetworkService: LambdaNetworkService,
  ) {
    super(twentyConfigService, configGroupHashService);
  }

  protected buildConfigKey(): string {
    return `${this.twentyConfigService.get('LOGIC_FUNCTION_TYPE')}|${this.configGroupHashService.computeHash(ConfigVariablesGroup.LOGIC_FUNCTION_CONFIG)}`;
  }

  protected createDriver(): LambdaSandboxDriver {
    const driverType = this.twentyConfigService.get('LOGIC_FUNCTION_TYPE');

    switch (driverType) {
      case LogicFunctionDriverType.DISABLED:
        return new DisabledLambdaSandboxDriver();

      case LogicFunctionDriverType.LOCAL:
        return new LocalLambdaSandboxDriver({
          maxConcurrentExecutions: this.twentyConfigService.get(
            'LOGIC_FUNCTION_LOCAL_MAX_CONCURRENT_EXECUTIONS',
          ),
          maxOldSpaceSizeMb: this.twentyConfigService.get(
            'LOGIC_FUNCTION_LOCAL_MAX_OLD_SPACE_SIZE_MB',
          ),
        });

      case LogicFunctionDriverType.LAMBDA: {
        const lambdaOptions = {
          ...getLambdaConnectionOptions(this.twentyConfigService),
          cacheStorageService: this.cacheStorageService,
          lambdaNetworkService: this.lambdaNetworkService,
        };

        return new AwsLambdaSandboxDriver(
          new LambdaToolFunctionsService(
            lambdaOptions,
            new LambdaAwsClientService(lambdaOptions),
            this.cacheLockService,
            new LambdaAwsClientService(lambdaOptions, 1),
          ),
          this.lambdaNetworkService,
        );
      }

      default:
        throw new Error(
          `Invalid Lambda sandbox driver type (${driverType}), check your .env file`,
        );
    }
  }
}
