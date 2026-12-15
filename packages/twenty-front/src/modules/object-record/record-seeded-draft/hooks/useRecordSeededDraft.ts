import { useLingui } from '@lingui/react/macro';
import { useEffect, useState } from 'react';
import { useToast } from 'twenty-ui/components/feedback';
import { useDebouncedCallback } from 'use-debounce';

import { useListenToBrowserEvent } from '@/browser-event/hooks/useListenToBrowserEvent';
import { createSaveQueue } from '@/object-record/record-seeded-draft/utils/createSaveQueue';

import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

const PERSIST_DEBOUNCE_MS = 500;
const SAVE_FAILED_TOAST_DEDUPE_KEY = 'record-seeded-draft-save-failed';

type UseRecordSeededDraftArgs<TDraft extends object> = {
  upstreamDraft: TDraft;
  onPersist: (draft: TDraft) => void | Promise<unknown>;
  persistDebounceMs?: number;
  // Changing it reseeds the draft and drops any pending persist of the previous record.
  resetKey?: string;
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
  const [saveQueue] = useState(() =>
    createSaveQueue({
      onPendingChange: setIsSavePending,
      onSaveFailed: ({ shouldRetry }) =>
        enqueueToast({
          status: shouldRetry ? 'warning' : 'error',
          dedupeKey: SAVE_FAILED_TOAST_DEDUPE_KEY,
          children: shouldRetry
            ? t`Your latest changes are not saved yet. Retrying automatically.`
            : t`Your latest changes could not be saved.`,
        }),
    }),
  );

  useListenToBrowserEvent({
    eventName: 'online',
    onBrowserEvent: saveQueue.retryFailedSave,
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

      saveQueue.run(() => onPersist(draftToPersist));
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
