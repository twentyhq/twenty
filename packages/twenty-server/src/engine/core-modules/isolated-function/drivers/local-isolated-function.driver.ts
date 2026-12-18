import { promises as fs } from 'fs';
import { join } from 'path';

import { Logger } from '@nestjs/common';

import { ISOLATED_FUNCTION_LOCAL_MAX_LOG_LENGTH } from 'src/engine/core-modules/isolated-function/constants/isolated-function-local-max-log-length.constant';
import {
  IsolatedFunctionException,
  IsolatedFunctionExceptionCode,
} from 'src/engine/core-modules/isolated-function/exceptions/isolated-function.exception';
import { type IsolatedFunctionDriver } from 'src/engine/core-modules/isolated-function/types/isolated-function-driver.type';
import { type IsolatedFunctionInvocation } from 'src/engine/core-modules/isolated-function/types/isolated-function-invocation.type';
import { type IsolatedFunctionIsolation } from 'src/engine/core-modules/isolated-function/types/isolated-function-isolation.type';
import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';
import { buildIsolatedFunctionNodeFlags } from 'src/engine/core-modules/isolated-function/utils/build-isolated-function-node-flags.util';
import { LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-timeout-error-type.constant';
import { LocalChildProcessRunnerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/services/local-child-process-runner.service';
import { buildLocalChildProcessEnv } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/utils/build-local-child-process-env.util';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';

export class LocalIsolatedFunctionDriver implements IsolatedFunctionDriver {
  private readonly logger = new Logger(LocalIsolatedFunctionDriver.name);
  private readonly childProcessRunner: LocalChildProcessRunnerService;
  private readonly maxOldSpaceSizeMb: number;

  constructor({
    maxConcurrentExecutions,
    maxOldSpaceSizeMb,
  }: {
    maxConcurrentExecutions: number;
    maxOldSpaceSizeMb: number;
  }) {
    this.childProcessRunner = new LocalChildProcessRunnerService({
      maxConcurrentExecutions,
      maxOldSpaceSizeMb,
    });
    this.maxOldSpaceSizeMb = maxOldSpaceSizeMb;
  }

  // Node's permission model only switches the network on or off, and only denies it from Node 25
  canEnforce(isolation: IsolatedFunctionIsolation): boolean {
    switch (isolation.egress.type) {
      case 'denyAll':
        return process.allowedNodeEnvironmentFlags.has('--allow-net');
      case 'allowlist':
        return false;
    }
  }

  async invoke({
    isolatedFunction,
    handlerCode,
    payload,
  }: {
    isolatedFunction: IsolatedFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    isolation: IsolatedFunctionIsolation;
  }): Promise<unknown> {
    const invocation: IsolatedFunctionInvocation<unknown> = { payload };
    const temporaryDirManager = new TemporaryDirManager();

    try {
      const { sourceTemporaryDir } = await temporaryDirManager.init();
      const handlerPath = join(sourceTemporaryDir, 'index.js');
      const writableDirectory = join(sourceTemporaryDir, 'tmp');

      await fs.writeFile(handlerPath, handlerCode);
      await fs.mkdir(writableDirectory);

      const runnerPath = await this.childProcessRunner.writeBootstrapRunner({
        dir: sourceTemporaryDir,
        builtFileAbsPath: handlerPath,
        handlerName: 'handler',
      });

      const { ok, result, errorType, error } =
        await this.childProcessRunner.runChild({
          runnerPath,
          executionDirectory: sourceTemporaryDir,
          env: buildLocalChildProcessEnv({
            hostEnv: process.env,
            functionEnv: {},
            temporaryDirectory: writableDirectory,
          }),
          nodeFlags: buildIsolatedFunctionNodeFlags({
            executionDirectory: sourceTemporaryDir,
            writableDirectory,
            maxOldSpaceSizeMb: this.maxOldSpaceSizeMb,
          }),
          payload: invocation,
          timeoutMs: isolatedFunction.timeoutSeconds * 1_000,
          maxOutputLength: ISOLATED_FUNCTION_LOCAL_MAX_LOG_LENGTH,
        });

      if (!ok) {
        this.logger.error(
          `${isolatedFunction.name} failed in its child process: ${error ?? 'no result'}`,
        );

        throw new IsolatedFunctionException(
          `${isolatedFunction.name} did not complete in its child process`,
          errorType === LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE
            ? IsolatedFunctionExceptionCode.TIMED_OUT
            : IsolatedFunctionExceptionCode.INVOKE_FAILED,
        );
      }

      return result;
    } finally {
      await temporaryDirManager.clean();
    }
  }
}
