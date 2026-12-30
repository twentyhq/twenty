import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { CoreAgentReviewerSelect } from '@/object-core/agents/components/CoreAgentReviewerSelect';
import { TextArea } from '@/ui/input/components/TextArea';

const StyledFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

type CoreAgentHumanReviewSectionProps = {
  humanReview: AgentHumanReview | null;
  onChange: (humanReview: AgentHumanReview | null) => void;
  isReadOnly: boolean;
};

export const CoreAgentHumanReviewSection = ({
  humanReview,
  onChange,
  isReadOnly,
}: CoreAgentHumanReviewSectionProps) => {
  const { t } = useLingui();

  return (
    <Section.Root>
      <Section.Header
        title={t`Human review`}
        description={t`Who can the agent ask in the inbox when it runs on its own?`}
      />
      <StyledFields>
        <CoreAgentReviewerSelect
          reviewer={humanReview?.reviewer ?? null}
          onChange={(reviewer) =>
            onChange(isDefined(reviewer) ? { ...humanReview, reviewer } : null)
          }
          disabled={isReadOnly}
        />
        {isDefined(humanReview) && (
          <TextArea
            textAreaId="agent-human-review-instructions-textarea"
            label={t`When to ask`}
            placeholder={t`Before emailing a customer. Leave empty to let the agent decide.`}
            minRows={2}
            maxRows={10}
            value={humanReview.instructions ?? ''}
            onChange={(instructions) =>
              onChange({ ...humanReview, instructions })
            }
            disabled={isReadOnly}
          />
        )}
      </StyledFields>
    </Section.Root>
  );
};
