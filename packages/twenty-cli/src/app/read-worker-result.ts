import { createToolingFailure } from '@/app/create-tooling-failure';
import { parseToolingResult } from '@/app/parse-tooling-result';
import { reportToolingDiagnostics } from '@/app/report-tooling-diagnostics';
import { toWorkerOutputDiagnostics } from '@/app/to-worker-output-diagnostics';
import { type AppWorkerOutput } from '@/app/types/app-worker-output.type';
import { type ToolingResult } from '@/app/types/tooling-result.type';
import { type CommandContext } from '@/catalog/types/command-context.type';

type WorkerResultOptions<TData> = {
  worker: { result: unknown; output: AppWorkerOutput };
  parseData: (data: unknown) => { data: TData } | undefined;
};

export const readWorkerResult = <TData>({
  worker,
  parseData,
}: WorkerResultOptions<TData>): ToolingResult<TData> => {
  const result = parseToolingResult({ value: worker.result, parseData });

  return {
    ...result,
    diagnostics: [
      ...result.diagnostics,
      ...toWorkerOutputDiagnostics(worker.output),
    ],
  };
};

export const readWorkerDataOrThrow = <TData>({
  context,
  sdkVersion,
  operation,
  ...options
}: WorkerResultOptions<TData> & {
  context: Pick<CommandContext, 'output' | 'outputMode'>;
  sdkVersion: string;
  operation?: Parameters<typeof createToolingFailure>[0]['operation'];
}) => {
  const result = readWorkerResult(options);
  const { diagnostics } = result;

  reportToolingDiagnostics({ diagnostics, context });

  if (!result.success) {
    throw createToolingFailure({
      error: result.error,
      diagnostics,
      sdkVersion,
      operation,
    });
  }

  return { data: result.data, diagnostics };
};
