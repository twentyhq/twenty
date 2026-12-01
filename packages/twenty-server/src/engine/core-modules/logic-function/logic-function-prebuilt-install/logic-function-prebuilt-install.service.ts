import { Inject, Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-driver-factory.token';
import { type LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { toPrebuiltBundleInstallException } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/to-prebuilt-bundle-install-exception';
import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { isLogicFunctionReadyForPrebuiltInstall } from 'src/engine/metadata-modules/logic-function/utils/is-logic-function-ready-for-prebuilt-install.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class LogicFunctionPrebuiltInstallService {
  private readonly logger = new Logger(
    LogicFunctionPrebuiltInstallService.name,
  );

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @Inject(LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN)
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
  ) {}

  async installPrebuiltBundleIfReady({
    workspaceId,
    applicationId,
    logicFunctionUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationId: string;
    logicFunctionUniversalIdentifier: string;
  }): Promise<FlatLogicFunction | undefined> {
    const { flatLogicFunctionMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
        'flatApplicationMaps',
      ]);

    const flatApplication = flatApplicationMaps.byId[applicationId];

    if (!isDefined(flatApplication)) {
      this.logger.warn(
        `Skipping prebuilt install: application ${applicationId} not found in workspace ${workspaceId}`,
      );

      return undefined;
    }

    const flatLogicFunction =
      flatLogicFunctionMaps.byUniversalIdentifier[
        logicFunctionUniversalIdentifier
      ];

    if (
      !isDefined(flatLogicFunction) ||
      flatLogicFunction.applicationId !== applicationId ||
      !isLogicFunctionReadyForPrebuiltInstall(flatLogicFunction)
    ) {
      return undefined;
    }

    try {
      await this.logicFunctionDriverFactory
        .getCurrentDriver()
        .installPrebuiltBundle({ flatLogicFunction, flatApplication });
    } catch (error) {
      const exception = toPrebuiltBundleInstallException({
        error,
        flatLogicFunction,
      });

      if (
        exception.code !==
        LogicFunctionExceptionCode.LOGIC_FUNCTION_RATE_LIMITED
      ) {
        this.logger.error(
          `Failed to install prebuilt bundle for function '${flatLogicFunction.id}': ${error instanceof Error ? error.message : String(error)}`,
          error instanceof Error ? error.stack : undefined,
        );
      }

      throw exception;
    }

    return flatLogicFunction;
  }
}
