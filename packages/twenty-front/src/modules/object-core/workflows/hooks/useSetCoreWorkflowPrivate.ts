import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { UpdateCoreWorkflowDocument } from '~/generated/graphql';
import { logError } from '~/utils/logError';

export const useSetCoreWorkflowPrivate = (coreWorkflowId: string) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [updateCoreWorkflow, { loading: saving }] = useMutation(
    UpdateCoreWorkflowDocument,
    { client: useApolloCoreClient() },
  );

  const setPrivate = async (isPrivate: boolean) => {
    try {
      const { data } = await updateCoreWorkflow({
        variables: { input: { coreWorkflowId, isPrivate } },
      });

      return data?.updateCoreWorkflow;
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who can see this workflow`,
      });

      return undefined;
    }
  };

  return { setPrivate, saving };
};
