import { useQuery } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { InformationBanner } from '@/information-banner/components/InformationBanner';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useRunCoreWorkflowsAsMe } from '@/workflow/run-identity/hooks/useRunCoreWorkflowsAsMe';
import { formatWorkflowNames } from '@/workflow/run-identity/utils/formatWorkflowNames';
import { GetCoreWorkflowsWithoutRunIdentityDocument } from '~/generated/graphql';
import { logError } from '~/utils/logError';

export const WorkflowsWithoutRunIdentityBanner = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const apolloCoreClient = useApolloCoreClient();
  const { runCoreWorkflowsAsMe, isChangingRunIdentity } =
    useRunCoreWorkflowsAsMe();
  const { data } = useQuery(GetCoreWorkflowsWithoutRunIdentityDocument, {
    client: apolloCoreClient,
    fetchPolicy: 'cache-and-network',
  });
  const workflows = data?.coreWorkflowsWithoutRunIdentity.workflows ?? [];

  if (!isNonEmptyArray(workflows)) {
    return null;
  }

  const workflowNames = formatWorkflowNames(workflows);

  const handleRunAsMe = async () => {
    try {
      await runCoreWorkflowsAsMe(workflows.map(({ id }) => id));
      enqueueToast({
        status: 'success',
        children: t`These workflows now run as you`,
      });
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who these workflows run as`,
      });
    }
  };

  return (
    <InformationBanner
      componentInstanceId="workflows-without-run-identity"
      status="error"
      variant="soft"
      message={plural(workflows.length, {
        one: `# workflow can't run, because who it ran as is no longer available: ${workflowNames}`,
        other: `# workflows can't run, because who they ran as is no longer available: ${workflowNames}`,
      })}
      buttonTitle={t`Run as me`}
      buttonOnClick={handleRunAsMe}
      isButtonDisabled={isChangingRunIdentity}
    />
  );
};
