import { useMutation } from '@apollo/client/react';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import {
  GetCoreWorkflowDocument,
  RunCoreWorkflowAsMeDocument,
} from '~/generated/graphql';

export const useRunCoreWorkflowAsMe = () => {
  const apolloCoreClient = useApolloCoreClient();
  const [runCoreWorkflowAsMeMutation] = useMutation(
    RunCoreWorkflowAsMeDocument,
    { client: apolloCoreClient },
  );

  const runCoreWorkflowAsMe = async (coreWorkflowId: string) => {
    await runCoreWorkflowAsMeMutation({
      variables: { input: { coreWorkflowId } },
    });
    await apolloCoreClient.refetchQueries({
      include: [GetCoreWorkflowDocument],
    });
  };

  return { runCoreWorkflowAsMe };
};
