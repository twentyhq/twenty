import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useEventTypes } from '@/event-types/hooks/useEventTypes';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAppEvents = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { eventTypes, isLoading } = useEventTypes();

  const installedApplications = currentWorkspace?.installedApplications ?? [];

  const appEvents = sortItemsByApplication({
    items: eventTypes,
    installedApplications,
    getLabel: (appEvent) => appEvent.label,
  });

  return {
    appEvents,
    selectableAppEvents: appEvents.filter(
      ({ canStartTrigger }) => canStartTrigger,
    ),
    twentyStandardApplicationId: installedApplications.find(
      isTwentyStandardApplication,
    )?.id,
    isLoading,
  };
};
