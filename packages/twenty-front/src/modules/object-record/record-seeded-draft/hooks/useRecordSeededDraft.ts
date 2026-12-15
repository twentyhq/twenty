import { useLingui } from '@lingui/react/macro';
import { useEffect, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { useDebouncedCallback } from 'use-debounce';

import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { isRetryableSaveError } from '@/object-record/record-seeded-draft/utils/isRetryableSaveError';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const PERSIST_DEBOUNCE_MS = 500;
const MAX_SAVE_RETRY_DELAY_MS = 30_000;
const MAX_FAILED_SAVE_ATTEMPTS = 10;
const SAVE_FAILED_TOAST_DEDUPE_KEY = 'record-seeded-draft-save-failed';

type UseRecordSeededDraftArgs<TDraft extends object> = {
  upstreamDraft: TDraft;
  onPersist: (draft: TDraft) => void | Promise<unknown>;
  persistDebounceMs?: number;
  // Changing it reseeds the draft and drops any pending persist of the previous record.
  resetKey?: string;
};

type Save = () => void | Promise<unknown>;

type SaveQueue = {
  isSaving: boolean;
  nextSave?: Save;
  failedSave?: Save;
  failedAttempts: number;
  retryTimeoutId?: ReturnType<typeof setTimeout>;
};

const startSave = (save: Save): Promise<unknown> => {
  try {
    return Promise.resolve(save());
  } catch (error) {
    return Promise.reject(error);
  }
};

type ScheduledPersist<TDraft> = {
  draftToPersist: TDraft;
  scheduledResetGeneration: number;
};

// Remote changes reach a pristine draft at once; a dirty draft wins on its debounced persist (last write wins).
// Our own persists echo back equal to the draft and only mark it pristine, never disrupting typing.
// Editors that debounce their own serialization call markDirty on raw changes so the gap never reads as pristine.
export const useRecordSeededDraft = <TDraft extends object>({
  upstreamDraft,
  onPersist,
  persistDebounceMs = PERSIST_DEBOUNCE_MS,
  resetKey,
}: UseRecordSeededDraftArgs<TDraft>) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [draft, setDraft] = useState<TDraft>(upstreamDraft);
  const [lastUpstreamDraft, setLastUpstreamDraft] =
    useState<TDraft>(upstreamDraft);
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  const [resyncCount, setResyncCount] = useState(0);
  const [resetGeneration, setResetGeneration] = useState(0);
  const [hasUncommittedEdit, setHasUncommittedEdit] = useState(false);
  const [isSavePending, setIsSavePending] = useState(false);
  // oxlint-disable-next-line twenty/no-state-useref
  const saveQueueRef = useRef<SaveQueue>({
    isSaving: false,
    failedAttempts: 0,
  });

  const runSaveInOrder = (save: Save) => {
    const saveQueue = saveQueueRef.current;

    if (saveQueue.isSaving) {
      saveQueue.nextSave = save;
      return;
    }

    if (save !== saveQueue.failedSave) {
      saveQueue.failedAttempts = 0;
    }

    clearTimeout(saveQueue.retryTimeoutId);
    saveQueue.retryTimeoutId = undefined;
    saveQueue.failedSave = undefined;
    saveQueue.isSaving = true;
    setIsSavePending(true);

    const runNextSave = () => {
      const nextSave = saveQueue.nextSave;

      saveQueue.isSaving = false;
      saveQueue.nextSave = undefined;

      if (!isDefined(nextSave)) {
        return false;
      }

      runSaveInOrder(nextSave);
      return true;
    };

    const handleSaveSucceeded = () => {
      if (!runNextSave()) {
        setIsSavePending(false);
      }
    };

    const handleSaveFailed = (error: unknown) => {
      saveQueue.failedAttempts += 1;

      if (runNextSave()) {
        return;
      }

      const shouldRetry =
        isRetryableSaveError(error) &&
        saveQueue.failedAttempts < MAX_FAILED_SAVE_ATTEMPTS;

      enqueueToast({
        status: shouldRetry ? 'warning' : 'error',
        dedupeKey: SAVE_FAILED_TOAST_DEDUPE_KEY,
        children: shouldRetry
          ? t`Your latest changes are not saved yet. Retrying automatically.`
          : t`Your latest changes could not be saved.`,
      });

      if (!shouldRetry) {
        setIsSavePending(false);
        return;
      }

      saveQueue.failedSave = save;
      saveQueue.retryTimeoutId = setTimeout(
        retryFailedSave,
        Math.min(
          1000 * 2 ** (saveQueue.failedAttempts - 1),
          MAX_SAVE_RETRY_DELAY_MS,
        ),
      );
    };

    startSave(save).then(handleSaveSucceeded, handleSaveFailed);
  };

  const retryFailedSave = () => {
    const { failedSave, isSaving } = saveQueueRef.current;

    if (isDefined(failedSave) && !isSaving) {
      runSaveInOrder(failedSave);
    }
  };

  useListenToBrowserEvent({
    eventName: 'online',
    onBrowserEvent: retryFailedSave,
  });

  // Cancelling the timer during render is unsafe, so each persist carries its reset generation and is dropped once stale.
  // A counter rather than the key, so going A to B back to A still drops A's first pending persist.
  const persistDebounced = useDebouncedCallback(
    ({
      draftToPersist,
      scheduledResetGeneration,
    }: ScheduledPersist<TDraft>) => {
      if (scheduledResetGeneration !== resetGeneration) {
        return;
      }

      runSaveInOrder(() => onPersist(draftToPersist));
    },
    persistDebounceMs,
  );

  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey);
    setLastUpstreamDraft(upstreamDraft);
    setDraft(upstreamDraft);
    setResyncCount((count) => count + 1);
    setResetGeneration((generation) => generation + 1);
    setHasUncommittedEdit(false);
  } else if (!isDeeplyEqual(upstreamDraft, lastUpstreamDraft)) {
    const isDraftPristine =
      !hasUncommittedEdit &&
      !persistDebounced.isPending() &&
      !isSavePending &&
      isDeeplyEqual(draft, lastUpstreamDraft);

    setLastUpstreamDraft(upstreamDraft);

    if (isDraftPristine) {
      setDraft(upstreamDraft);
      setResyncCount((count) => count + 1);
    }
  }

  // Trailing keystrokes must never be lost when the editor goes away.
  useEffect(() => () => persistDebounced.flush(), [persistDebounced]);

  const updateDraft = (partialDraft: Partial<TDraft>) => {
    const nextDraft = { ...draft, ...partialDraft };

    setDraft(nextDraft);
    setHasUncommittedEdit(false);
    persistDebounced({
      draftToPersist: nextDraft,
      scheduledResetGeneration: resetGeneration,
    });
  };

  // For editors whose serialized value arrives later: blocks adoption without scheduling a persist.
  const markDirty = () => {
    setHasUncommittedEdit(true);
  };

  return {
    draft,
    updateDraft,
    markDirty,
    flush: persistDebounced.flush,
    isDirty:
      hasUncommittedEdit ||
      persistDebounced.isPending() ||
      isSavePending ||
      !isDeeplyEqual(draft, lastUpstreamDraft),
    draftResyncKey: resyncCount,
  };
};
