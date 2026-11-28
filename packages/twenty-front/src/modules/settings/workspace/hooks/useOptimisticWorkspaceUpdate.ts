import { useMutation } from '@apollo/client/react';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { workspaceAppearanceSavesState } from '@/settings/workspace/states/workspaceAppearanceSavesState';
import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { isWorkspaceAppearanceShowing } from '@/settings/workspace/utils/isWorkspaceAppearanceShowing';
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
    store.set(
      workspaceAppearanceSavesState.atom,
      ({ pendingCount, confirmed }) => ({
        pendingCount: pendingCount + 1,
        confirmed:
          pendingCount === 0 ? rollback : { ...rollback, ...confirmed },
      }),
    );
    applyToCurrentWorkspace(update);

    try {
      const result = await updateWorkspace({ variables: { input: update } });

      if (isDefined(result.error)) {
        throw result.error;
      }

      store.set(workspaceAppearanceSavesState.atom, (saves) => ({
        ...saves,
        confirmed: { ...saves.confirmed, ...update },
      }));
    } catch (error) {
      if (
        isWorkspaceAppearanceShowing({
          workspace: store.get(currentWorkspaceState.atom),
          appearance: update,
        })
      ) {
        const { confirmed } = store.get(workspaceAppearanceSavesState.atom);

        applyToCurrentWorkspace({
          ...(isDefined(update.accentColor) && {
            accentColor: confirmed.accentColor,
          }),
          ...(isDefined(update.uiScale) && { uiScale: confirmed.uiScale }),
        });
      }
      logError(error);
    } finally {
      store.set(workspaceAppearanceSavesState.atom, (saves) => ({
        ...saves,
        pendingCount: saves.pendingCount - 1,
      }));
    }
  };

  return { updateWorkspaceOptimistically };
};
