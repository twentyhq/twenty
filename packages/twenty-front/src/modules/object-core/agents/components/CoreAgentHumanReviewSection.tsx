import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreAgentReviewerSelect } from '@/object-core/agents/components/CoreAgentReviewerSelect';
import { useCoreAgentDraft } from '@/object-core/agents/hooks/useCoreAgentDraft';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { TextArea } from '@/ui/input/components/TextArea';

const StyledFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

type CoreAgentHumanReviewSectionProps = {
  agent: CoreAgent;
  isReadOnly: boolean;
};

export const CoreAgentHumanReviewSection = ({
  agent,
  isReadOnly,
}: CoreAgentHumanReviewSectionProps) => {
  const { t } = useLingui();
  const {
    draft: { humanReview },
    updateDraft,
  } = useCoreAgentDraft(agent);

  return (
    <Section.Root>
      <Section.Header
        title={t`Human review`}
        description={t`Who can the agent ask in the inbox when it runs on its own?`}
      />
      <StyledFields>
        <CoreAgentReviewerSelect agent={agent} isReadOnly={isReadOnly} />
        {isDefined(humanReview) && (
          <TextArea
            textAreaId="agent-human-review-instructions-textarea"
            label={t`When to ask`}
            placeholder={t`Before emailing a customer. Leave empty to let the agent decide.`}
            minRows={2}
            maxRows={10}
            value={humanReview.instructions ?? ''}
            onChange={(instructions) =>
              updateDraft((currentDraft) => ({
                ...currentDraft,
                humanReview: { ...humanReview, instructions },
              }))
            }
            disabled={isReadOnly}
          />
        )}
      </StyledFields>
    </Section.Root>
  );
};
