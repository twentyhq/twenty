type SlotPriority = 'priority' | 'normal';

// A held slot the budget may take back while a request waits: how far its
// visual is from the screen (0 on screen, never taken), and how to tell it
// the slot is gone.
type SlotReclaim = {
  distanceFromViewport: () => number;
  onReclaimed: () => void;
};

type SlotRequest = {
  priority?: SlotPriority;
  onGranted: () => void;
  reclaim?: SlotReclaim;
};

type SlotRecord = {
  priority: SlotPriority;
  onGranted: () => void;
  reclaim?: SlotReclaim;
  state: 'pending' | 'held' | 'settled';
};

export type WebGlContextBudget = {
  // Returns settle(): idempotent; dequeues a pending request or releases a
  // held slot. The ONLY cleanup consumers ever call.
  request: (slotRequest: SlotRequest) => () => void;
  getActiveCount: () => number;
  getPendingCount: () => number;
  getMaxActive: () => number;
};

// Opaque to the budget: browsers return number, Node returns Timeout,
// test fakes return counters — the budget never inspects it, only hands
// it back to the same host's clearTimeout.
type TimeoutHandle = unknown;

type BudgetHost = {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
  setTimeout: (callback: () => void, delayMs: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
};

type CreateWebGlContextBudgetOptions = {
  maxActive: number;
  host?: BudgetHost;
};

// Grants are paced through idle time so six visuals entering the viewport
// in one frame don't compile shaders in the same task.
const PRIORITY_GRANT_TIMEOUT_MS = 0;
const NORMAL_GRANT_TIMEOUT_MS = 80;

function getDefaultHost(): BudgetHost {
  return {
    requestIdleCallback:
      typeof requestIdleCallback === 'function'
        ? (callback, options) => requestIdleCallback(callback, options)
        : undefined,
    cancelIdleCallback:
      typeof cancelIdleCallback === 'function'
        ? (handle) => cancelIdleCallback(handle)
        : undefined,
    setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
    // The default host only ever receives handles it produced above.
    clearTimeout: (handle) =>
      clearTimeout(handle as ReturnType<typeof setTimeout>),
  };
}

// The single owner of context-slot state. There is no try-then-subscribe
// API on purpose: acquisition is request-or-queue inside one module, so
// the released-in-the-gap race of the previous engine is unrepresentable.
// Held slots are identified by their record (not a counter), so a stale
// cleanup can only ever release its own slot — double-release is a no-op.
export function createWebGlContextBudget({
  maxActive,
  host = getDefaultHost(),
}: CreateWebGlContextBudgetOptions): WebGlContextBudget {
  const pending: SlotRecord[] = [];
  const held = new Set<SlotRecord>();

  let scheduledDrain:
    | { kind: 'idle'; handle: number }
    | { kind: 'timeout'; handle: TimeoutHandle }
    | null = null;
  let scheduledDrainPriority: SlotPriority | null = null;

  const nextPending = (): SlotRecord | undefined =>
    pending.find((record) => record.priority === 'priority') ?? pending[0];

  const cancelScheduledDrain = () => {
    if (scheduledDrain === null) {
      return;
    }
    if (scheduledDrain.kind === 'idle') {
      host.cancelIdleCallback?.(scheduledDrain.handle);
    } else {
      host.clearTimeout(scheduledDrain.handle);
    }
    scheduledDrain = null;
    scheduledDrainPriority = null;
  };

  const drainOne = () => {
    scheduledDrain = null;
    scheduledDrainPriority = null;

    if (held.size >= maxActive) {
      return;
    }
    const record = nextPending();
    if (record === undefined) {
      return;
    }

    pending.splice(pending.indexOf(record), 1);
    record.state = 'held';
    held.add(record);
    record.onGranted();

    scheduleDrain();
  };

  // Full while a request waits: the held slot furthest off screen goes
  // back now, instead of holding on through its owner's grace timer while
  // the visual on screen stays blank. A slot on screen is never taken.
  const reclaimFurthest = (): boolean => {
    let furthest: SlotRecord | undefined;
    let furthestDistance = 0;
    for (const record of held) {
      const distance = record.reclaim?.distanceFromViewport() ?? 0;
      if (distance > furthestDistance) {
        furthest = record;
        furthestDistance = distance;
      }
    }
    if (furthest === undefined) {
      return false;
    }
    held.delete(furthest);
    furthest.state = 'settled';
    furthest.reclaim?.onReclaimed();
    return true;
  };

  const scheduleDrain = () => {
    if (held.size >= maxActive) {
      if (pending.length === 0 || !reclaimFurthest()) {
        return;
      }
    }
    const record = nextPending();
    if (record === undefined) {
      return;
    }

    // A waiting priority request preempts an already-scheduled normal drain.
    if (scheduledDrain !== null) {
      if (
        record.priority === 'priority' &&
        scheduledDrainPriority === 'normal'
      ) {
        cancelScheduledDrain();
      } else {
        return;
      }
    }

    const timeout =
      record.priority === 'priority'
        ? PRIORITY_GRANT_TIMEOUT_MS
        : NORMAL_GRANT_TIMEOUT_MS;

    if (host.requestIdleCallback) {
      scheduledDrain = {
        kind: 'idle',
        handle: host.requestIdleCallback(drainOne, { timeout }),
      };
    } else {
      scheduledDrain = {
        kind: 'timeout',
        handle: host.setTimeout(drainOne, timeout),
      };
    }
    scheduledDrainPriority = record.priority;
  };

  return {
    request({ priority = 'normal', onGranted, reclaim }) {
      const record: SlotRecord = {
        priority,
        onGranted,
        reclaim,
        state: 'pending',
      };
      pending.push(record);
      scheduleDrain();

      return function settle() {
        if (record.state === 'settled') {
          return;
        }
        if (record.state === 'pending') {
          const index = pending.indexOf(record);
          if (index !== -1) {
            pending.splice(index, 1);
          }
          record.state = 'settled';
          return;
        }
        // held → release exactly this record's slot, then let the queue move.
        held.delete(record);
        record.state = 'settled';
        scheduleDrain();
      };
    },
    getActiveCount: () => held.size,
    getPendingCount: () => pending.length,
    getMaxActive: () => maxActive,
  };
}
