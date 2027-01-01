import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';

import { CoreAgentHumanReviewSection } from '@/object-core/agents/components/CoreAgentHumanReviewSection';
import { CoreAgentModelSection } from '@/object-core/agents/components/CoreAgentModelSection';
import { CoreAgentPermissionsSection } from '@/object-core/agents/components/CoreAgentPermissionsSection';
import { CoreAgentTriggerReadAccessCallout } from '@/object-core/agents/components/CoreAgentTriggerReadAccessCallout';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { type CoreAgentFormValues } from '@/object-core/agents/validation-schemas/coreAgentFormSchema';
import { TriggersSection } from '@/triggers/components/TriggersSection';
import { TextArea } from '@/ui/input/components/TextArea';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type CoreAgentSettingsContentProps = {
  agent: CoreAgent;
  formValues: CoreAgentFormValues;
  onFieldChange: (
    field: keyof CoreAgentFormValues,
    value: CoreAgentFormValues[keyof CoreAgentFormValues],
  ) => void;
  isReadOnly: boolean;
};

export const CoreAgentSettingsContent = ({
  agent,
  formValues,
  onFieldChange,
  isReadOnly,
}: CoreAgentSettingsContentProps) => {
  const { t } = useLingui();
  const isAiChatInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );

  return (
    <>
      <CoreAgentTriggerReadAccessCallout
        agent={agent}
        isReadOnly={isReadOnly}
      />
      <TriggersSection
        targetId={{ agentId: agent.id }}
        isReadOnly={isReadOnly}
      />
      <Section.Root>
        <Section.Header
          title={t`Instructions`}
          description={t`What should the agent do every time it runs?`}
        />
        <TextArea
          textAreaId="agent-prompt-textarea"
          placeholder={t`Write some instructions`}
          minRows={7}
          maxRows={20}
          value={formValues.prompt}
          onChange={(value) => onFieldChange('prompt', value)}
          disabled={isReadOnly}
        />
      </Section.Root>
      {isAiChatInboxEnabled && (
        <CoreAgentHumanReviewSection agent={agent} isReadOnly={isReadOnly} />
      )}
      <CoreAgentPermissionsSection agent={agent} isReadOnly={isReadOnly} />
      <CoreAgentModelSection
        formValues={formValues}
        onFieldChange={onFieldChange}
        isReadOnly={isReadOnly}
      />
      <Section.Root>
        <Section.Header
          title={t`Description`}
          description={t`Optional · A short summary of what this agent does`}
        />
        <TextArea
          textAreaId="agent-description-textarea"
          placeholder={t`Write a description`}
          minRows={1}
          maxRows={6}
          value={formValues.description ?? ''}
          onChange={(value) => onFieldChange('description', value)}
          disabled={isReadOnly}
        />
      </Section.Root>
    </>
  );
};
