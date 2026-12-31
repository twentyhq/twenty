import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useEventTypes } from '@/event-types/hooks/useEventTypes';
import { type AppEvent } from '@/triggers/types/AppEvent';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

export const useAppEvents = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { eventTypes, isLoading } = useEventTypes();

  const installedApplications = currentWorkspace?.installedApplications ?? [];

  const appEvents = sortItemsByApplication({
    items: eventTypes,
    installedApplications,
    getLabel: (eventType) => eventType.label,
  }).map((eventType): AppEvent => {
    const application = installedApplications.find(
      ({ id }) => id === eventType.applicationId,
    );

    return {
      ...eventType,
      applicationName: isDefined(application)
        ? getApplicationDisplayName({ application, currentWorkspace })
        : undefined,
      isSystemEvent: isTwentyStandardApplication(application),
    };
  });

  return {
    appEvents,
    selectableAppEvents: appEvents.filter(
      ({ canStartTrigger }) => canStartTrigger,
    ),
    isLoading,
  };
};
