import { useQuery } from '@apollo/client/react';

import { isTwentyStandardApplication } from '@/applications/utils/isTwentyStandardApplication';
import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useAppEvents = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { data, loading } = useQuery(FindManyEventMetadataDocument, {
    fetchPolicy: 'cache-and-network',
  });

  const installedApplications = currentWorkspace?.installedApplications ?? [];

  const twentyStandardApplicationId = installedApplications.find(
    isTwentyStandardApplication,
  )?.id;

  return {
    // Twenty's own events are not dispatched to triggers yet
    appEvents: sortItemsByApplication({
      items: (data?.findManyEventMetadata ?? []).filter(
        ({ applicationId }) => applicationId !== twentyStandardApplicationId,
      ),
      installedApplications,
      getLabel: (appEvent) => appEvent.label,
    }),
    isLoading: loading,
  };
};
