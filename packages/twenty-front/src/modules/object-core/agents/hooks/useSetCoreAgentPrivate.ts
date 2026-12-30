import { useMutation } from '@apollo/client/react';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { UpdateOneAgentDocument } from '~/generated-metadata/graphql';

export const useSetCoreAgentPrivate = (agentId: string) => {
  const { enqueueToast } = useToast();
  const [updateAgent, { loading: isSaving }] = useMutation(
    UpdateOneAgentDocument,
  );

  const setPrivate = async (isPrivate: boolean) => {
    try {
      const { data } = await updateAgent({
        variables: { input: { id: agentId, isPrivate } },
      });

      return data?.updateOneAgent;
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));

      return undefined;
    }
  };

  return { setPrivate, isSaving };
};
