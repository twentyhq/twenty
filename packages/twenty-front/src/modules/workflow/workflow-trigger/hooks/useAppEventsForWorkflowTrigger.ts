import { useQuery } from '@apollo/client/react';

import { sortAppEventsByLabel } from '@/workflow/workflow-trigger/utils/sortAppEventsByLabel';
import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useAppEventsForWorkflowTrigger = () => {
  const { data } = useQuery(FindManyEventMetadataDocument, {
    fetchPolicy: 'cache-and-network',
  });

  return sortAppEventsByLabel(data?.findManyEventMetadata ?? []);
};
