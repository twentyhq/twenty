import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';

import { GetInboxAttentionDocument } from '~/generated-metadata/graphql';

export const useRefreshInboxAttention = () => {
  const client = useApolloClient();

  const refreshInboxAttention = useCallback(() => {
    client
      .refetchQueries({ include: [GetInboxAttentionDocument] })
      .catch(() => undefined);
  }, [client]);

  return { refreshInboxAttention };
};
