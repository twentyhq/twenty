import { runWorkerPool } from 'src/database/commands/command-runners/utils/run-worker-pool.util';

const createDeferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });

  return { promise, resolve };
};

const flushMicrotasks = () => new Promise((res) => setImmediate(res));

describe('runWorkerPool', () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  it('processes every item exactly once without exceeding maxWorkers in flight', async () => {
    const items = Array.from({ length: 10 }, (_, index) => `item-${index}`);
    const processed: string[] = [];
    const workerIds = new Set<number>();
    let inFlight = 0;
    let maxInFlight = 0;

    const result = await runWorkerPool({
      items,
      maxWorkers: 3,
      shouldStop: () => false,
      work: async ({ item, workerId }) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        workerIds.add(workerId);
        await flushMicrotasks();
        processed.push(item);
        inFlight--;
      },
    });

    expect(result).toEqual({ interrupted: false, untouchedCount: 0 });
    expect([...processed].sort()).toEqual([...items].sort());
    expect(maxInFlight).toBe(3);
    expect([...workerIds].sort()).toEqual([1, 2, 3]);
  });

  it('hands a free worker the next item without waiting for slower workers', async () => {
    const slowItem = createDeferred();
    const startedItems: string[] = [];

    const poolPromise = runWorkerPool({
      items: ['slow', 'fast-1', 'fast-2', 'fast-3'],
      maxWorkers: 2,
      shouldStop: () => false,
      work: async ({ item }) => {
        startedItems.push(item);

        if (item === 'slow') {
          await slowItem.promise;
        }
      },
    });

    await flushMicrotasks();

    expect(startedItems).toEqual(['slow', 'fast-1', 'fast-2', 'fast-3']);

    slowItem.resolve();
    await poolPromise;
  });

  it('stops handing out items once shouldStop returns true and lets in-flight items finish', async () => {
    const processed: string[] = [];
    let isShutdownRequested = false;

    const result = await runWorkerPool({
      items: ['a', 'b', 'c', 'd', 'e'],
      maxWorkers: 2,
      shouldStop: () => isShutdownRequested,
      work: async ({ item }) => {
        await flushMicrotasks();
        processed.push(item);
        isShutdownRequested = true;
      },
    });

    expect(result).toEqual({ interrupted: true, untouchedCount: 3 });
    expect(processed.sort()).toEqual(['a', 'b']);
  });

  it('rethrows the first error once in-flight items settle and stops dequeuing', async () => {
    const processed: string[] = [];

    await expect(
      runWorkerPool({
        items: ['a', 'b', 'c', 'd', 'e'],
        maxWorkers: 2,
        shouldStop: () => false,
        work: async ({ item }) => {
          if (item === 'a') {
            throw new Error('boom');
          }

          await flushMicrotasks();
          processed.push(item);
        },
      }),
    ).rejects.toThrow('boom');

    expect(processed).toEqual(['b']);
  });

  it('returns without starting workers when there is nothing to process', async () => {
    const work = jest.fn();

    const result = await runWorkerPool({
      items: [],
      maxWorkers: 4,
      shouldStop: () => false,
      work,
    });

    expect(result).toEqual({ interrupted: false, untouchedCount: 0 });
    expect(work).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5])('rejects maxWorkers=%p', async (maxWorkers) => {
    await expect(
      runWorkerPool({
        items: ['a'],
        maxWorkers,
        shouldStop: () => false,
        work: jest.fn(),
      }),
    ).rejects.toThrow('maxWorkers must be a positive integer');
  });
});
