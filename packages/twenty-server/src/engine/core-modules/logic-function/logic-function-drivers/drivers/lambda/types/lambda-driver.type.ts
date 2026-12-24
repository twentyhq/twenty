import { type LambdaClientConfig } from '@aws-sdk/client-lambda';
import { type LogicFunctionExecutionContext } from 'twenty-shared/logic-function';

import { type LambdaNetworkService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-network.service';
import { type ApplicationDependencyFilesService } from 'src/engine/core-modules/application/application-package/application-dependency-files.service';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import {
  type LogicFunctionTranspileParams,
  type LogicFunctionWarmUpApplicationParams,
} from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export type LambdaDriverExecutorPayload = {
  code?: string;
  params: object;
  context: LogicFunctionExecutionContext;
  env: Record<string, string>;
  handlerName: string;
  bundlePath?: string;
};

export type LambdaDriverWarmUpPayload = {
  isWarmUp: true;
  skipsBundle?: boolean;
  env: Record<string, string>;
};

export type YarnInstallLambdaPayload = {
  action: 'createLayer';
  packageJson: string;
  yarnLock: string;
  presignedUploadUrl: string;
  egressProxyUrl?: string;
};

export type YarnInstallLambdaResult = {
  success: boolean;
};

export type BuilderLambdaPayload = LogicFunctionTranspileParams & {
  action: 'transpile';
};

export type BuilderLambdaResult = {
  builtCode: string;
};

export type LambdaDriverOptions = LambdaConnectionOptions & {
  logicFunctionResourceService: LogicFunctionResourceService;
  applicationDependencyFilesService: ApplicationDependencyFilesService;
  sdkClientArchiveService: SdkClientArchiveService;
  cacheLockService: CacheLockService;
  cacheStorageService: CacheStorageService;
  workspaceCacheService: WorkspaceCacheService;
  coreEntityCacheService: CoreEntityCacheService;
  lambdaNetworkService: LambdaNetworkService;
  requestApplicationWarmUp: (
    params: LogicFunctionWarmUpApplicationParams & {
      applicationUniversalIdentifier: string;
    },
  ) => Promise<void>;
};

export type LambdaEgressProxyConfig = {
  url: string;
  tokenPrivateKey: string;
};

export type LambdaVpcConfig = {
  subnetIds: string[];
  securityGroupIds: string[];
};

export type LambdaConnectionOptions = LambdaClientConfig & {
  region: string;
  lambdaRole: string;
  subhostingRole?: string;
  layerBucket: string;
  layerBucketRegion: string;
  resourceNamespace: string;
  resourceTags?: Record<string, string>;
};

export enum LambdaExecutionPhase {
  BUILD = 'build',
  FETCH_CODE = 'fetch-code',
  INVOKE = 'invoke',
}
