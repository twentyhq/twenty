import { useQuery } from '@apollo/client/react';

import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useAppEventsForWorkflowTrigger = () => {
  const { data } = useQuery(FindManyEventMetadataDocument, {
    fetchPolicy: 'cache-and-network',
  });

  return [...(data?.findManyEventMetadata ?? [])].sort((left, right) =>
    left.label.localeCompare(right.label),
  );
};
