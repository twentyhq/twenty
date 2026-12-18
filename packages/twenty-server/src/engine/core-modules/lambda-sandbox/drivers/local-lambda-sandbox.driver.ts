import { promises as fs } from 'fs';
import { join } from 'path';

import { Logger } from '@nestjs/common';

import { LAMBDA_SANDBOX_LOCAL_MAX_LOG_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-local-max-log-length.constant';
import {
  LambdaSandboxException,
  LambdaSandboxExceptionCode,
} from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { type LambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-driver.type';
import { type LambdaSandboxInvocation } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-invocation.type';
import { type LambdaSandboxEgress } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-egress.type';
import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';
import { buildLocalLambdaSandboxNodeFlags } from 'src/engine/core-modules/lambda-sandbox/utils/build-local-lambda-sandbox-node-flags.util';
import { LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-timeout-error-type.constant';
import { LocalChildProcessRunnerService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/services/local-child-process-runner.service';
import { buildLocalChildProcessEnv } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/local/utils/build-local-child-process-env.util';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';

export class LocalLambdaSandboxDriver implements LambdaSandboxDriver {
  private readonly logger = new Logger(LocalLambdaSandboxDriver.name);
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
  canEnforce(egress: LambdaSandboxEgress): boolean {
    switch (egress.type) {
      case 'denyAll':
        return process.allowedNodeEnvironmentFlags.has('--allow-net');
      case 'allowlist':
        return false;
    }
  }

  async invoke({
    sandboxFunction,
    handlerCode,
    payload,
  }: {
    sandboxFunction: LambdaSandboxFunction;
    handlerCode: string;
    workspaceId: string;
    payload: unknown;
    egress: LambdaSandboxEgress;
  }): Promise<unknown> {
    const invocation: LambdaSandboxInvocation<unknown> = { payload };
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
          nodeFlags: buildLocalLambdaSandboxNodeFlags({
            executionDirectory: sourceTemporaryDir,
            writableDirectory,
            maxOldSpaceSizeMb: this.maxOldSpaceSizeMb,
          }),
          payload: invocation,
          timeoutMs: sandboxFunction.timeoutSeconds * 1_000,
          maxOutputLength: LAMBDA_SANDBOX_LOCAL_MAX_LOG_LENGTH,
        });

      if (!ok) {
        this.logger.error(
          `${sandboxFunction.name} failed in its child process: ${error ?? 'no result'}`,
        );

        throw new LambdaSandboxException(
          `${sandboxFunction.name} did not complete in its child process`,
          errorType === LOGIC_FUNCTION_TIMEOUT_ERROR_TYPE
            ? LambdaSandboxExceptionCode.TIMED_OUT
            : LambdaSandboxExceptionCode.INVOKE_FAILED,
        );
      }

      return result;
    } finally {
      await temporaryDirManager.clean();
    }
  }
}
