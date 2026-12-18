import { Injectable } from '@nestjs/common';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { LambdaIsolatedFunctionDriver } from 'src/engine/core-modules/isolated-function/drivers/lambda-isolated-function.driver';
import { LocalIsolatedFunctionDriver } from 'src/engine/core-modules/isolated-function/drivers/local-isolated-function.driver';
import { type IsolatedFunctionDriver } from 'src/engine/core-modules/isolated-function/types/isolated-function-driver.type';
import { LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { getLambdaConnectionOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-connection-options.util';
import { LogicFunctionDriverType } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { DriverFactoryBase } from 'src/engine/core-modules/twenty-config/dynamic-factory.base';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

// Isolated functions run wherever logic functions run, so they share its config group
@Injectable()
export class IsolatedFunctionDriverFactory extends DriverFactoryBase<IsolatedFunctionDriver> {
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
    return `${this.isLambdaDriver() ? 'lambda' : 'local'}|${this.configGroupHashService.computeHash(ConfigVariablesGroup.LOGIC_FUNCTION_CONFIG)}`;
  }

  protected createDriver(): IsolatedFunctionDriver {
    if (!this.isLambdaDriver()) {
      return new LocalIsolatedFunctionDriver({
        maxConcurrentExecutions: this.twentyConfigService.get(
          'LOGIC_FUNCTION_LOCAL_MAX_CONCURRENT_EXECUTIONS',
        ),
        maxOldSpaceSizeMb: this.twentyConfigService.get(
          'LOGIC_FUNCTION_LOCAL_MAX_OLD_SPACE_SIZE_MB',
        ),
      });
    }

    const lambdaOptions = {
      ...getLambdaConnectionOptions(this.twentyConfigService),
      cacheStorageService: this.cacheStorageService,
      lambdaNetworkService: this.lambdaNetworkService,
    };

    return new LambdaIsolatedFunctionDriver(
      new LambdaToolFunctionsService(
        lambdaOptions,
        new LambdaAwsClientService(lambdaOptions),
        this.cacheLockService,
        new LambdaAwsClientService(lambdaOptions, 1),
      ),
      this.lambdaNetworkService,
    );
  }

  private isLambdaDriver(): boolean {
    return (
      this.twentyConfigService.get('LOGIC_FUNCTION_TYPE') ===
      LogicFunctionDriverType.LAMBDA
    );
  }
}
