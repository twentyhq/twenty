import { type StreamCallbacks } from 'src/engine/core-modules/code-interpreter/drivers/interfaces/code-interpreter-driver.interface';

export const runWithDuration = async <TResult>({
  run,
  onRunEnd,
}: {
  run: () => Promise<TResult>;
  onRunEnd: StreamCallbacks['onRunEnd'];
}): Promise<TResult> => {
  const startedAt = performance.now();

  try {
    return await run();
  } finally {
    onRunEnd?.(performance.now() - startedAt);
  }
};
