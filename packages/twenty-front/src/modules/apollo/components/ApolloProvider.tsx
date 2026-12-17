import { ApolloProvider as ApolloProviderBase } from '@apollo/client/react';
import { useMemo } from 'react';

import { useApolloFactory } from '@/apollo/hooks/useApolloFactory';
import { createFrontComponentBatchLink } from '@/front-components/utils/createFrontComponentBatchLink';
import { REACT_APP_SERVER_BASE_URL } from '~/config';

export const ApolloProvider = ({ children }: React.PropsWithChildren) => {
  const frontComponentBatchLink = useMemo(createFrontComponentBatchLink, []);
  const apolloClient = useApolloFactory({
    uri: `${REACT_APP_SERVER_BASE_URL}/metadata`,
    extraLinks: [frontComponentBatchLink],
    devtools: { enabled: process.env.IS_DEBUG_MODE === 'true' },
  });

  if (process.env.NODE_ENV === 'development') {
    window.__APOLLO_CLIENT__ = apolloClient;
  }

  return (
    <ApolloProviderBase client={apolloClient}>{children}</ApolloProviderBase>
  );
};
