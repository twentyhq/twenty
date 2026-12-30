import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useEventTypes } from '@/event-types/hooks/useEventTypes';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAppEvents = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { eventTypes, isLoading } = useEventTypes();

  const installedApplications = currentWorkspace?.installedApplications ?? [];

  const twentyStandardApplicationId = installedApplications.find(
    isTwentyStandardApplication,
  )?.id;

  return {
    // Twenty's own events are not dispatched to triggers yet
    appEvents: sortItemsByApplication({
      items: eventTypes.filter(
        ({ applicationId }) => applicationId !== twentyStandardApplicationId,
      ),
      installedApplications,
      getLabel: (appEvent) => appEvent.label,
    }),
    isLoading,
  };
};
