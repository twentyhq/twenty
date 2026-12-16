import { type LambdaClientConfig } from '@aws-sdk/client-lambda';
import { type LogicFunctionExecutionContext } from 'twenty-shared/logic-function';

import { type ApplicationDependencyFilesService } from 'src/engine/core-modules/application/application-package/application-dependency-files.service';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type LogicFunctionTranspileParams } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { type LogicFunctionResourceService } from 'src/engine/core-modules/logic-function/logic-function-resource/logic-function-resource.service';
import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export type LambdaDriverExecutorPayload = {
  code?: string;
  params: object;
  context: LogicFunctionExecutionContext;
  env: Record<string, string>;
  handlerName: string;
};

export type LambdaDriverWarmUpPayload = {
  isWarmUp: true;
  env: Record<string, string>;
};

export type YarnInstallLambdaPayload = {
  action: 'createLayer';
  packageJson: string;
  yarnLock: string;
  presignedUploadUrl: string;
};

export type YarnInstallLambdaResult = {
  success: boolean;
};

export type BuilderLambdaPayload = LogicFunctionTranspileParams & {
  action: 'transpile';
  egressProxyUrl?: string;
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
  egressProxyConfig?: {
    url: string;
    tokenPrivateKey: string;
  };
  vpcConfig?: LambdaVpcConfig;
};

export type LambdaVpcConfig = {
  subnetIds: string[];
  securityGroupIds: string[];
};

export type SystemFunctionEgress =
  | { allowedOutboundHosts: readonly [] }
  | {
      allowedOutboundHosts: string[];
      workspaceId: string;
      functionNamePrefix: string;
      timeoutSeconds: number;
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
