import { useQuery } from '@apollo/client/react';

import { type TriggerTargetId } from '@/triggers/types/TriggerTargetId';
import { FindTriggersOfTargetDocument } from '~/generated-metadata/graphql';

export const useTriggersOfTarget = (targetId: TriggerTargetId) => {
  const { data, loading, error } = useQuery(FindTriggersOfTargetDocument, {
    variables: targetId,
    fetchPolicy: 'cache-and-network',
  });

  return {
    triggers: data?.triggers ?? [],
    isLoading: loading && !data,
    error,
  };
};
