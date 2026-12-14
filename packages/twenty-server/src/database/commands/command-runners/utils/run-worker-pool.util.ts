import { isDefined } from 'twenty-shared/utils';

export type RunWorkerPoolResult = {
  interrupted: boolean;
  untouchedCount: number;
};

// Workers share one queue on the event loop: claiming an index is synchronous,
// so no lock is needed for two workers to never take the same item.
export const runWorkerPool = async <TItem>({
  items,
  maxWorkers,
  shouldStop,
  work,
}: {
  items: TItem[];
  maxWorkers: number;
  shouldStop: () => boolean;
  work: (args: {
    item: TItem;
    index: number;
    workerId: number;
  }) => Promise<void>;
}): Promise<RunWorkerPoolResult> => {
  if (!Number.isInteger(maxWorkers) || maxWorkers < 1) {
    throw new Error(`maxWorkers must be a positive integer, got ${maxWorkers}`);
  }

  let nextIndex = 0;
  let interrupted = false;
  let workerFailure: { error: unknown } | undefined;

  const runWorker = async (workerId: number): Promise<void> => {
    while (nextIndex < items.length && !isDefined(workerFailure)) {
      if (shouldStop()) {
        interrupted = true;

        return;
      }

      const index = nextIndex++;

      try {
        await work({ item: items[index], index, workerId });
      } catch (error) {
        workerFailure ??= { error };
      }
    }
  };

  const workerCount = Math.min(maxWorkers, items.length);

  await Promise.all(
    Array.from({ length: workerCount }, (_, workerIndex) =>
      runWorker(workerIndex + 1),
    ),
  );

  if (isDefined(workerFailure)) {
    throw workerFailure.error;
  }

  return { interrupted, untouchedCount: items.length - nextIndex };
};
