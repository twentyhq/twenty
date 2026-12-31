import { useQuery } from '@apollo/client/react';
import { isNonEmptyString } from '@sniptt/guards';
import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { useFocusedPaneLocation } from '@/pane-page/hooks/useFocusedPaneLocation';

import { FindOneAgentDocument } from '~/generated-metadata/graphql';

export const useCurrentCoreAgent = () => {
  const { pathname } = useFocusedPaneLocation();
  const agentId = matchPath(AppPath.AgentShowPage, pathname)?.params.agentId;

  const { data } = useQuery(FindOneAgentDocument, {
    variables: { id: agentId ?? '' },
    skip: !isNonEmptyString(agentId),
  });

  return data?.findOneAgent;
};
