import { useQuery } from '@apollo/client/react';
import { FindManyMcpServersDocument } from '~/generated-metadata/graphql';

export const useFindManyMcpServers = () => {
  const { data, loading, error } = useQuery(FindManyMcpServersDocument);

  return { mcpServers: data?.mcpServers ?? [], loading, error };
};
