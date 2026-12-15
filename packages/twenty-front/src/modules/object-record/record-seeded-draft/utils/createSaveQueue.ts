import { isDefined } from 'twenty-shared/utils';

type Save = () => void | Promise<unknown>;

type CreateSaveQueueArgs = {
  onPendingChange: (isPending: boolean) => void;
};

const startSave = (save: Save): Promise<unknown> => {
  try {
    return Promise.resolve(save());
  } catch (error) {
    return Promise.reject(error);
  }
};

export const createSaveQueue = ({ onPendingChange }: CreateSaveQueueArgs) => {
  let isSaving = false;
  let nextSave: Save | undefined;

  const run = (save: Save) => {
    if (isSaving) {
      nextSave = save;
      return;
    }

    isSaving = true;
    onPendingChange(true);

    const runNextSave = () => {
      const saveToRun = nextSave;

      isSaving = false;
      nextSave = undefined;

      if (isDefined(saveToRun)) {
        run(saveToRun);
        return;
      }

      onPendingChange(false);
    };

    startSave(save).then(runNextSave, (error: unknown) => {
      runNextSave();
      throw error;
    });
  };

  return { run };
};
