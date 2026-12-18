import { promises as fs } from 'fs';
import { join } from 'path';

import { type LambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-driver.type';
import { type LambdaSandboxEgress } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-egress.type';
import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';
import { getLambdaSandboxResultOrThrow } from 'src/engine/core-modules/lambda-sandbox/utils/get-lambda-sandbox-result-or-throw.util';
import { runLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/run-lambda-sandbox-child.util';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import {
  type ConcurrencyLimiter,
  createConcurrencyLimiter,
} from 'src/utils/create-concurrency-limiter.util';

export class LocalLambdaSandboxDriver implements LambdaSandboxDriver {
  private readonly runWithConcurrencyLimit: ConcurrencyLimiter;
  private readonly maxOldSpaceSizeMb: number;

  constructor({
    maxConcurrentExecutions,
    maxOldSpaceSizeMb,
  }: {
    maxConcurrentExecutions: number;
    maxOldSpaceSizeMb: number;
  }) {
    this.runWithConcurrencyLimit = createConcurrencyLimiter(
      maxConcurrentExecutions,
    );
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
    const outcome = await this.runWithConcurrencyLimit(async () => {
      const temporaryDirManager = new TemporaryDirManager();

      try {
        const { sourceTemporaryDir } = await temporaryDirManager.init();
        const entryPath = join(sourceTemporaryDir, 'index.js');

        await fs.writeFile(entryPath, handlerCode);

        return await runLambdaSandboxChild({
          entryPath,
          payload,
          timeoutMs: sandboxFunction.timeoutSeconds * 1_000,
          maxOldSpaceSizeMb: this.maxOldSpaceSizeMb,
        });
      } finally {
        await temporaryDirManager.clean();
      }
    });

    return getLambdaSandboxResultOrThrow({
      sandboxFunctionName: sandboxFunction.name,
      outcome,
    });
  }
}
