import { promises as fs } from 'fs';
import { join } from 'path';

import { Sandbox } from '@e2b/code-interpreter';
import { Logger } from '@nestjs/common';
import { isNonEmptyString } from '@sniptt/guards';

import { isDefined } from 'twenty-shared/utils';

import {
  CODE_INTERPRETER_MAX_OUTPUT_FILE_COUNT,
  CODE_INTERPRETER_MAX_OUTPUT_FILE_SIZE_BYTES,
  DEFAULT_CODE_INTERPRETER_IDLE_TIMEOUT_MS,
  DEFAULT_CODE_INTERPRETER_TIMEOUT_MS,
} from 'src/engine/core-modules/code-interpreter/code-interpreter.constants';
import { getOrCreateSessionSandbox } from 'src/engine/core-modules/code-interpreter/drivers/utils/get-or-create-session-sandbox.util';
import { releaseSessionSandboxes } from 'src/engine/core-modules/code-interpreter/drivers/utils/release-session-sandboxes.util';
import { sweepExpiredSessionSandboxes } from 'src/engine/core-modules/code-interpreter/drivers/utils/sweep-expired-session-sandboxes.util';
import { getMimeType } from 'src/engine/core-modules/code-interpreter/utils/get-mime-type.util';
import { runWithDuration } from 'src/engine/core-modules/code-interpreter/utils/run-with-duration.util';
import { truncateCodeInterpreterOutput } from 'src/engine/core-modules/code-interpreter/utils/truncate-code-interpreter-output.util';

import {
  type CodeExecutionResult,
  type CodeInterpreterDriver,
  type ExecutionContext,
  type InputFile,
  type OutputFile,
  type StreamCallbacks,
} from './interfaces/code-interpreter-driver.interface';

export type E2BDriverOptions = {
  apiKey: string;
  template: string;
  timeoutMs?: number;
  idleTimeoutMs?: number;
};

const SANDBOX_SCRIPTS_PATH = join(__dirname, '..', 'sandbox-scripts');

async function uploadDirectoryToSandbox(
  sandbox: Sandbox,
  localPath: string,
  remotePath: string,
) {
  const entries = await fs.readdir(localPath, { withFileTypes: true });

  for (const entry of entries) {
    const localEntryPath = join(localPath, entry.name);
    const remoteEntryPath = `${remotePath}/${entry.name}`;

    if (entry.isDirectory()) {
      await uploadDirectoryToSandbox(sandbox, localEntryPath, remoteEntryPath);
    } else {
      const content = await fs.readFile(localEntryPath);
      const arrayBuffer = new Uint8Array(content).buffer;

      await sandbox.files.write(remoteEntryPath, arrayBuffer);
    }
  }
}

export class E2BDriver implements CodeInterpreterDriver {
  private readonly logger = new Logger(E2BDriver.name);
  private readonly lastRunBySessionId = new Map<string, Promise<void>>();

  constructor(private options: E2BDriverOptions) {}

  async execute(
    code: string,
    files?: InputFile[],
    context?: ExecutionContext,
    callbacks?: StreamCallbacks,
  ): Promise<CodeExecutionResult> {
    const run = () => this.executeInSandbox(code, files, context, callbacks);

    return isDefined(context?.sessionId)
      ? this.runAfterPreviousInSession(context.sessionId, run)
      : run();
  }

  // Parallel calls share one sandbox that runs them in turn, so waiting here keeps the wait out of the billed time.
  private async runAfterPreviousInSession<TResult>(
    sessionId: string,
    run: () => Promise<TResult>,
  ): Promise<TResult> {
    const previousRun =
      this.lastRunBySessionId.get(sessionId) ?? Promise.resolve();
    const result = previousRun.then(run);
    const currentRun = result.then(
      () => undefined,
      () => undefined,
    );

    this.lastRunBySessionId.set(sessionId, currentRun);

    try {
      return await result;
    } finally {
      if (this.lastRunBySessionId.get(sessionId) === currentRun) {
        this.lastRunBySessionId.delete(sessionId);
      }
    }
  }

  private async executeInSandbox(
    code: string,
    files?: InputFile[],
    context?: ExecutionContext,
    callbacks?: StreamCallbacks,
  ): Promise<CodeExecutionResult> {
    const { apiKey, template } = this.options;
    const sessionId = context?.sessionId;
    const timeoutMs =
      this.options.timeoutMs ?? DEFAULT_CODE_INTERPRETER_TIMEOUT_MS;

    let sandbox: Sandbox;
    let isReused = false;
    let keepWarm = false;

    if (isDefined(sessionId)) {
      keepWarm = true;
      ({ sandbox, isReused } = await getOrCreateSessionSandbox({
        sandboxApi: Sandbox,
        apiKey,
        template,
        sessionId,
        actorKey: context?.actorKey,
        timeoutMs,
      }));
    } else {
      sandbox = await Sandbox.create(template, { apiKey, timeoutMs });
    }

    try {
      if (!isReused) {
        try {
          await uploadDirectoryToSandbox(
            sandbox,
            SANDBOX_SCRIPTS_PATH,
            '/home/user/scripts',
          );
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);

          this.logger.warn(`Failed to upload sandbox scripts: ${reason}`);
        }
      }

      if (isReused) {
        await this.resetOutputDirectory(sandbox);
      }

      for (const file of files ?? []) {
        const arrayBuffer = new Uint8Array(file.content).buffer;

        await sandbox.files.write(`/home/user/${file.filename}`, arrayBuffer);
      }

      const envSetup = context?.env
        ? `import os\n${Object.entries(context.env)
            .map(([key, value]) => {
              const escapedValue = value
                .replace(/\\/g, '\\\\')
                .replace(/'/g, "\\'")
                .replace(/\n/g, '\\n')
                .replace(/\r/g, '\\r');

              return `os.environ['${key}'] = '${escapedValue}'`;
            })
            .join('\n')}\n\n`
        : '';

      const outputFiles: OutputFile[] = [];
      let chartCounter = 0;

      const execution = await runWithDuration({
        run: () =>
          sandbox.runCode(envSetup + code, {
            onStdout: (data) => callbacks?.onStdout?.(data.line),
            onStderr: (data) => callbacks?.onStderr?.(data.line),
            onResult: async (result) => {
              if (
                !isNonEmptyString(result.png) ||
                outputFiles.length >= CODE_INTERPRETER_MAX_OUTPUT_FILE_COUNT
              ) {
                return;
              }

              const outputFile: OutputFile = {
                filename: `chart-${chartCounter++}.png`,
                content: Buffer.from(result.png, 'base64'),
                mimeType: 'image/png',
              };

              outputFiles.push(outputFile);
              await callbacks?.onResult?.(outputFile);
            },
          }),
        onRunEnd: callbacks?.onRunEnd,
      });

      try {
        const outputDir = await sandbox.files.list('/home/user/output');

        for (const file of outputDir) {
          if (outputFiles.length >= CODE_INTERPRETER_MAX_OUTPUT_FILE_COUNT) {
            break;
          }

          if (file.type !== 'file' || isDefined(file.symlinkTarget)) {
            continue;
          }

          if (file.size > CODE_INTERPRETER_MAX_OUTPUT_FILE_SIZE_BYTES) {
            this.logger.warn(
              `Skipping output file ${file.name}: ${file.size} bytes exceeds the size limit`,
            );
            continue;
          }

          const content = await sandbox.files.read(
            `/home/user/output/${file.name}`,
            { format: 'bytes' },
          );

          const outputFile: OutputFile = {
            filename: file.name,
            content: Buffer.from(content),
            mimeType: getMimeType(file.name),
          };

          outputFiles.push(outputFile);
          await callbacks?.onResult?.(outputFile);
        }
      } catch {
        // Output directory doesn't exist - that's fine
      }

      return {
        stdout: truncateCodeInterpreterOutput(execution.logs.stdout.join('\n')),
        stderr: truncateCodeInterpreterOutput(execution.logs.stderr.join('\n')),
        exitCode: execution.error ? 1 : 0,
        files: outputFiles,
        error: execution.error?.value,
      };
    } finally {
      if (keepWarm) {
        await this.pauseAfterIdle(sandbox);
      } else {
        await sandbox.kill();
      }
    }
  }

  private async pauseAfterIdle(sandbox: Sandbox): Promise<void> {
    const idleTimeoutMs =
      this.options.idleTimeoutMs ?? DEFAULT_CODE_INTERPRETER_IDLE_TIMEOUT_MS;

    try {
      await sandbox.setTimeout(idleTimeoutMs);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);

      this.logger.warn(`Failed to shorten sandbox idle time: ${reason}`);
    }
  }

  private async resetOutputDirectory(sandbox: Sandbox): Promise<void> {
    const outputDirectory = '/home/user/output';

    try {
      if (await sandbox.files.exists(outputDirectory)) {
        await sandbox.files.remove(outputDirectory);
      }

      await sandbox.files.makeDir(outputDirectory);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);

      this.logger.warn(
        `Failed to reset reused sandbox output directory; results may include stale files: ${reason}`,
      );
    }
  }

  async releaseSession(sessionId: string): Promise<void> {
    await releaseSessionSandboxes(Sandbox, this.options.apiKey, sessionId);
  }

  async sweepExpiredSessions(maxAgeMs: number): Promise<number> {
    return sweepExpiredSessionSandboxes(Sandbox, this.options.apiKey, maxAgeMs);
  }
}
