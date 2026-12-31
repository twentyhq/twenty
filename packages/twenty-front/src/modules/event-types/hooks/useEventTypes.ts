import { useQuery } from '@apollo/client/react';

import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useEventTypes = () => {
  const { data, loading, error, refetch } = useQuery(
    FindManyEventMetadataDocument,
    {
      fetchPolicy: 'cache-and-network',
    },
  );

  return {
    eventTypes: data?.findManyEventMetadata ?? [],
    isLoading: loading,
    error,
    refetch,
  };
};
