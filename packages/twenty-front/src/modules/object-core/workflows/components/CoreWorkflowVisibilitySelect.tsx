import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { CORE_WORKFLOW_VISIBILITY_OPTIONS } from '@/object-core/workflows/constants/CoreWorkflowVisibilityOptions';
import { Select } from '@/ui/input/components/Select';
import {
  type GetCoreWorkflowQuery,
  UpdateCoreWorkflowDocument,
} from '~/generated/graphql';
import { logError } from '~/utils/logError';

type CoreWorkflowVisibilitySelectProps = {
  coreWorkflow: Pick<
    NonNullable<GetCoreWorkflowQuery['coreWorkflow']>,
    'id' | 'isPrivate' | 'canChangeVisibility'
  >;
};

export const CoreWorkflowVisibilitySelect = ({
  coreWorkflow,
}: CoreWorkflowVisibilitySelectProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [updateCoreWorkflow, { loading }] = useMutation(
    UpdateCoreWorkflowDocument,
    { client: useApolloCoreClient() },
  );

  const handleChange = async (isPrivate: boolean) => {
    try {
      await updateCoreWorkflow({
        variables: { input: { coreWorkflowId: coreWorkflow.id, isPrivate } },
      });
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Could not change who can see this workflow`,
      });
    }
  };

  return (
    <Select
      dropdownId={`core-workflow-visibility-${coreWorkflow.id}`}
      fullWidth
      disabled={!coreWorkflow.canChangeVisibility || loading}
      value={coreWorkflow.isPrivate}
      options={CORE_WORKFLOW_VISIBILITY_OPTIONS.map(
        ({ isPrivate, label, contextualText }) => ({
          value: isPrivate,
          label: t(label),
          contextualText: t(contextualText),
        }),
      )}
      onChange={handleChange}
    />
  );
};
