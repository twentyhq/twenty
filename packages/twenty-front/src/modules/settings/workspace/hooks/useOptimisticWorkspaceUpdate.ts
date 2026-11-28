import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { workspaceAppearanceSavesState } from '@/settings/workspace/states/workspaceAppearanceSavesState';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const useOptimisticWorkspaceUpdate = () => {
  const store = useStore();
  const [updateWorkspace] = useMutation(UpdateWorkspaceDocument);

  const applyToCurrentWorkspace = (values: WorkspaceAppearance) =>
    store.set(currentWorkspaceState.atom, (workspace) =>
      isDefined(workspace) ? { ...workspace, ...values } : workspace,
    );

  const updateWorkspaceOptimistically = async ({
    update,
    rollback,
  }: {
    update: WorkspaceAppearance;
    rollback: WorkspaceAppearance;
  }) => {
    const savesBefore = store.get(workspaceAppearanceSavesState.atom);
    const sequence = savesBefore.lastSequence + 1;
    const isFirstPendingSave = savesBefore.pendingCount === 0;

    store.set(workspaceAppearanceSavesState.atom, {
      pendingCount: savesBefore.pendingCount + 1,
      lastSequence: sequence,
      confirmedSequenceByField: isFirstPendingSave
        ? {}
        : savesBefore.confirmedSequenceByField,
      confirmed: isFirstPendingSave
        ? rollback
        : { ...rollback, ...savesBefore.confirmed },
    });
    applyToCurrentWorkspace(update);

    try {
      const result = await updateWorkspace({ variables: { input: update } });

      if (isDefined(result.error)) {
        throw result.error;
      }

      store.set(workspaceAppearanceSavesState.atom, (saves) => {
        const isNewerThanConfirmed = (field: keyof WorkspaceAppearance) =>
          isDefined(update[field]) &&
          sequence > (saves.confirmedSequenceByField[field] ?? 0);
        const isAccentColorNewer = isNewerThanConfirmed('accentColor');
        const isUiScaleNewer = isNewerThanConfirmed('uiScale');

        return {
          ...saves,
          confirmedSequenceByField: {
            ...saves.confirmedSequenceByField,
            ...(isAccentColorNewer && { accentColor: sequence }),
            ...(isUiScaleNewer && { uiScale: sequence }),
          },
          confirmed: {
            ...saves.confirmed,
            ...(isAccentColorNewer && { accentColor: update.accentColor }),
            ...(isUiScaleNewer && { uiScale: update.uiScale }),
          },
        };
      });
    } catch (error) {
      logError(error);
    } finally {
      const saves = store.get(workspaceAppearanceSavesState.atom);

      store.set(workspaceAppearanceSavesState.atom, {
        ...saves,
        pendingCount: saves.pendingCount - 1,
      });

      if (saves.pendingCount === 1) {
        applyToCurrentWorkspace(saves.confirmed);
      }
    }
  };

  return { updateWorkspaceOptimistically };
};
