import { type ChildProcess, spawn } from 'child_process';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { Readable } from 'stream';

import { LAMBDA_SANDBOX_CHILD_RESULT_FILE_DESCRIPTOR } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-child-result-file-descriptor.constant';
import { LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-diagnostic-length.constant';
import { LAMBDA_SANDBOX_MAX_RESULT_BYTES } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-result-bytes.constant';
import { lambdaSandboxRunOutcomeSchema } from 'src/engine/core-modules/lambda-sandbox/schemas/lambda-sandbox-run-outcome.schema';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';
import { buildLambdaSandboxChildEnv } from 'src/engine/core-modules/lambda-sandbox/utils/build-lambda-sandbox-child-env.util';
import { buildLambdaSandboxChildNodeFlags } from 'src/engine/core-modules/lambda-sandbox/utils/build-lambda-sandbox-child-node-flags.util';

const parseChildOutput = ({
  output,
  diagnostic,
}: {
  output: string;
  diagnostic: string;
}): LambdaSandboxRunOutcome => {
  const failedOutcome: LambdaSandboxRunOutcome = {
    type: 'failed',
    reason: diagnostic || 'The child process exited without a valid result',
  };

  try {
    const parsedOutcome = lambdaSandboxRunOutcomeSchema.safeParse(
      JSON.parse(output),
    );

    return parsedOutcome.success ? parsedOutcome.data : failedOutcome;
  } catch {
    return failedOutcome;
  }
};

const collectChildOutcome = ({
  child,
  payload,
  timeoutMs,
}: {
  child: ChildProcess;
  payload: unknown;
  timeoutMs: number;
}): Promise<LambdaSandboxRunOutcome> =>
  new Promise((resolve) => {
    const resultStream =
      child.stdio[LAMBDA_SANDBOX_CHILD_RESULT_FILE_DESCRIPTOR];
    const resultChunks: Buffer[] = [];
    let resultByteLength = 0;
    let diagnostic = '';
    let stoppedOutcome: LambdaSandboxRunOutcome | undefined;

    const stopChild = (outcome: LambdaSandboxRunOutcome) => {
      stoppedOutcome ??= outcome;
      child.kill('SIGKILL');
    };

    const timeout = setTimeout(
      () => stopChild({ type: 'timedOut' }),
      Math.max(timeoutMs, 0),
    );

    if (!(resultStream instanceof Readable)) {
      stopChild({
        type: 'failed',
        reason: 'The child process has no result pipe',
      });
    } else {
      resultStream.on('data', (chunk: Buffer) => {
        resultByteLength += chunk.length;

        if (resultByteLength > LAMBDA_SANDBOX_MAX_RESULT_BYTES) {
          stopChild({
            type: 'failed',
            reason: `The result is larger than ${LAMBDA_SANDBOX_MAX_RESULT_BYTES} bytes`,
          });

          return;
        }

        resultChunks.push(chunk);
      });
    }

    child.stderr?.on('data', (chunk: Buffer) => {
      diagnostic = (diagnostic + chunk.toString()).slice(
        -LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH,
      );
    });
    child.stdin?.on('error', () => undefined);
    child.once('error', (error) =>
      stopChild({ type: 'failed', reason: error.message }),
    );
    child.once('close', () => {
      clearTimeout(timeout);
      resolve(
        stoppedOutcome ??
          parseChildOutput({
            output: Buffer.concat(resultChunks).toString(),
            diagnostic,
          }),
      );
    });

    child.stdin?.end(JSON.stringify(payload));
  });

export const runLambdaSandboxChild = async ({
  entryPath,
  payload,
  egressProxyUrl,
  timeoutMs,
  maxOldSpaceSizeMb,
}: {
  entryPath: string;
  payload: unknown;
  egressProxyUrl?: string;
  timeoutMs: number;
  maxOldSpaceSizeMb?: number;
}): Promise<LambdaSandboxRunOutcome> => {
  // The permission model checks resolved paths, and the temporary directory is a symlink on macOS
  const writableDirectory = await fs.mkdtemp(
    join(await fs.realpath(tmpdir()), 'lambda-sandbox-'),
  );

  try {
    const resolvedEntryPath = await fs.realpath(entryPath);
    const child = spawn(
      process.execPath,
      [
        ...buildLambdaSandboxChildNodeFlags({
          readableDirectory: dirname(resolvedEntryPath),
          writableDirectory,
          allowNetwork: egressProxyUrl !== undefined,
          maxOldSpaceSizeMb,
        }),
        resolvedEntryPath,
      ],
      {
        cwd: writableDirectory,
        env: buildLambdaSandboxChildEnv({ writableDirectory, egressProxyUrl }),
        stdio: ['pipe', 'ignore', 'pipe', 'pipe'],
      },
    );

    return await collectChildOutcome({ child, payload, timeoutMs });
  } finally {
    await fs.rm(writableDirectory, { recursive: true, force: true });
  }
};
