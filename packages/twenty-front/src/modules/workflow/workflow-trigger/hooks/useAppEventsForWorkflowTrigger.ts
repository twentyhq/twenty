import { useQuery } from '@apollo/client/react';

import { sortItemsByApplication } from '@/applications/utils/sortItemsByApplication';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useAppEventsForWorkflowTrigger = () => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const { data, loading } = useQuery(FindManyEventMetadataDocument, {
    fetchPolicy: 'cache-and-network',
  });

  return {
    appEvents: sortItemsByApplication({
      items: data?.findManyEventMetadata ?? [],
      installedApplications: currentWorkspace?.installedApplications ?? [],
      getLabel: (appEvent) => appEvent.label,
    }),
    isLoading: loading,
  };
};
