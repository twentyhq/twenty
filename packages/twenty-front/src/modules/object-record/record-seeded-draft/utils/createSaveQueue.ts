import { isDefined } from 'twenty-shared/utils';

import { isRetryableSaveError } from '@/object-record/record-seeded-draft/utils/isRetryableSaveError';

const MAX_SAVE_RETRY_DELAY_MS = 30_000;
const MAX_FAILED_SAVE_ATTEMPTS = 10;

type Save = () => void | Promise<unknown>;

type CreateSaveQueueArgs = {
  onPendingChange: (isPending: boolean) => void;
  onSaveFailed: ({ willRetry }: { willRetry: boolean }) => void;
};

const startSave = (save: Save): Promise<unknown> => {
  try {
    return Promise.resolve(save());
  } catch (error) {
    return Promise.reject(error);
  }
};

// Runs saves one at a time, keeps only the latest waiting one, and retries network failures with backoff.
export const createSaveQueue = ({
  onPendingChange,
  onSaveFailed,
}: CreateSaveQueueArgs) => {
  let isSaving = false;
  let nextSave: Save | undefined;
  let failedSave: Save | undefined;
  let failedAttempts = 0;
  let retryTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const runNextSave = () => {
    const saveToRun = nextSave;

    isSaving = false;
    nextSave = undefined;

    if (!isDefined(saveToRun)) {
      return false;
    }

    run(saveToRun);
    return true;
  };

  const run = (save: Save) => {
    if (isSaving) {
      nextSave = save;
      return;
    }

    if (save !== failedSave) {
      failedAttempts = 0;
    }

    clearTimeout(retryTimeoutId);
    retryTimeoutId = undefined;
    failedSave = undefined;
    isSaving = true;
    onPendingChange(true);

    const handleSaveSucceeded = () => {
      if (!runNextSave()) {
        onPendingChange(false);
      }
    };

    const handleSaveFailed = (error: unknown) => {
      failedAttempts += 1;

      if (runNextSave()) {
        return;
      }

      const willRetry =
        isRetryableSaveError(error) &&
        failedAttempts < MAX_FAILED_SAVE_ATTEMPTS;

      onSaveFailed({ willRetry });

      if (!willRetry) {
        onPendingChange(false);
        return;
      }

      failedSave = save;
      retryTimeoutId = setTimeout(
        retryFailedSave,
        Math.min(1000 * 2 ** (failedAttempts - 1), MAX_SAVE_RETRY_DELAY_MS),
      );
    };

    startSave(save).then(handleSaveSucceeded, handleSaveFailed);
  };

  const retryFailedSave = () => {
    if (isDefined(failedSave) && !isSaving) {
      run(failedSave);
    }
  };

  return { run, retryFailedSave };
};
