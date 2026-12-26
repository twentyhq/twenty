import { useMutation } from '@apollo/client/react';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import {
  GetCoreWorkflowDocument,
  GetCoreWorkflowsWithoutRunIdentityDocument,
  RunCoreWorkflowsAsMeDocument,
} from '~/generated/graphql';

export const useRunCoreWorkflowsAsMe = () => {
  const apolloCoreClient = useApolloCoreClient();
  const [runCoreWorkflowsAsMeMutation, { loading }] = useMutation(
    RunCoreWorkflowsAsMeDocument,
    { client: apolloCoreClient },
  );

  const runCoreWorkflowsAsMe = async (coreWorkflowIds: string[]) => {
    await runCoreWorkflowsAsMeMutation({
      variables: { input: { coreWorkflowIds } },
    });
    await apolloCoreClient.refetchQueries({
      include: [
        GetCoreWorkflowDocument,
        GetCoreWorkflowsWithoutRunIdentityDocument,
      ],
    });
  };

  return { runCoreWorkflowsAsMe, isChangingRunIdentity: loading };
};
