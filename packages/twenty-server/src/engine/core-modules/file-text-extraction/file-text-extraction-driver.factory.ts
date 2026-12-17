import { Injectable } from '@nestjs/common';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { LambdaFileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/drivers/lambda-file-text-extraction.driver';
import { LocalFileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/drivers/local-file-text-extraction.driver';
import { type FileTextExtractionDriver } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-driver.type';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { LambdaToolFunctionsService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-tool-functions.service';
import { getLambdaConnectionOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-connection-options.util';
import { LogicFunctionDriverType } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { DriverFactoryBase } from 'src/engine/core-modules/twenty-config/dynamic-factory.base';
import { ConfigVariablesGroup } from 'src/engine/core-modules/twenty-config/enums/config-variables-group.enum';
import { ConfigGroupHashService } from 'src/engine/core-modules/twenty-config/services/config-group-hash.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

// Where logic functions run in Lambda, files are parsed there too, away from the server's environment and network
@Injectable()
export class FileTextExtractionDriverFactory extends DriverFactoryBase<FileTextExtractionDriver> {
  constructor(
    twentyConfigService: TwentyConfigService,
    configGroupHashService: ConfigGroupHashService,
    private readonly fileService: FileService,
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

  protected createDriver(): FileTextExtractionDriver {
    if (!this.isLambdaDriver()) {
      return new LocalFileTextExtractionDriver(this.fileService, {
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

    return new LambdaFileTextExtractionDriver(
      new LambdaToolFunctionsService(
        lambdaOptions,
        new LambdaAwsClientService(lambdaOptions),
        this.cacheLockService,
        new LambdaAwsClientService(lambdaOptions, 1),
      ),
      this.lambdaNetworkService,
      this.fileService,
    );
  }

  private isLambdaDriver(): boolean {
    return (
      this.twentyConfigService.get('LOGIC_FUNCTION_TYPE') ===
      LogicFunctionDriverType.LAMBDA
    );
  }
}
