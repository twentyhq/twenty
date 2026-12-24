import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { CoreWorkflowVisibilitySelect } from '@/object-core/workflows/components/CoreWorkflowVisibilitySelect';
import { useCoreWorkflowVersion } from '@/object-core/workflows/versions/hooks/useCoreWorkflowVersion';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { WorkflowRunIdentity } from '@/workflow/run-identity/components/WorkflowRunIdentity';
import { GetCoreWorkflowDocument } from '~/generated/graphql';

type CoreWorkflowSettingsTabProps = {
  coreWorkflowId: string;
  coreWorkflowVersionId: string | undefined;
};

export const CoreWorkflowSettingsTab = ({
  coreWorkflowId,
  coreWorkflowVersionId,
}: CoreWorkflowSettingsTabProps) => {
  const { t } = useLingui();
  const { data } = useQuery(GetCoreWorkflowDocument, {
    client: useApolloCoreClient(),
    variables: { coreWorkflowId },
  });
  const { coreWorkflowVersion } = useCoreWorkflowVersion(coreWorkflowVersionId);
  const coreWorkflow = data?.coreWorkflow;

  if (!isDefined(coreWorkflow)) {
    return null;
  }

  return (
    <SettingsPageContainer>
      <Section.Root>
        <Section.Header
          title={t`Who it runs as`}
          description={t`The workflow can only see and change what they can`}
        />
        {isDefined(coreWorkflowVersion) && (
          <WorkflowRunIdentity
            runsAs={coreWorkflow.runsAs}
            trigger={coreWorkflowVersion.trigger}
          />
        )}
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Who can see it`}
          description={
            coreWorkflow.canChangeVisibility
              ? t`Who can find and open this workflow`
              : t`Only the person who created this workflow can change this`
          }
        />
        <CoreWorkflowVisibilitySelect coreWorkflow={coreWorkflow} />
      </Section.Root>
    </SettingsPageContainer>
  );
};
