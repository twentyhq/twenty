import { useQuery } from '@apollo/client/react';

import { SuspendedUserWorkspacesDocument } from '~/generated-metadata/graphql';

export const useSuspendedUserIds = () => {
  const { data, error } = useQuery(SuspendedUserWorkspacesDocument, {
    fetchPolicy: 'cache-and-network',
  });

  return {
    suspendedUserIds: data?.suspendedUserWorkspaces.map(({ userId }) => userId),
    suspendedUserIdsError: error,
  };
};
