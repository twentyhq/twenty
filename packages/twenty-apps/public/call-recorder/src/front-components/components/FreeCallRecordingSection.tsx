import styled from '@emotion/styled';
import { isUndefined } from '@sniptt/guards';
import { useLocale } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { ProgressBar } from 'twenty-ui/primitives/feedback';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { type FreeCallRecordingUsage } from 'src/front-components/types/free-call-recording-usage.type';
import { formatCallRecordingDate } from 'src/front-components/utils/format-call-recording-date.util';
import { formatFreeCallRecordingMinutes } from 'src/front-components/utils/format-free-call-recording-minutes.util';

const StyledUsage = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[2]};
  padding: ${() => themeCssVariables.spacing[4]};
`;

const StyledUsageText = styled.div`
  color: ${() => themeCssVariables.font.color.secondary};
  font-size: ${() => themeCssVariables.font.size.sm};
  line-height: ${() => themeCssVariables.text.lineHeight.lg};
`;

type FreeCallRecordingSectionProps = {
  usage: FreeCallRecordingUsage;
};

export const FreeCallRecordingSection = ({
  usage,
}: FreeCallRecordingSectionProps) => {
  const locale = useLocale();
  const usedSummary = `${formatFreeCallRecordingMinutes(usage.usedMinutes)} of ${formatFreeCallRecordingMinutes(usage.freeMinutes)} used`;
  const resetsOn = formatCallRecordingDate({
    dateTime: usage.resetsAt,
    locale,
  });

  return (
    <Section.Root>
      <Section.Header
        title="Free call recording"
        description="Included with your plan and shared by the whole workspace. Recording beyond it uses credits."
      />
      <Card.Root fullWidth>
        <StyledUsage>
          <ProgressBar
            value={(usage.usedMinutes / usage.freeMinutes) * 100}
            aria-label="Free call recording minutes used"
            backgroundColor={themeCssVariables.background.tertiary}
            withBorderRadius
          />
          <StyledUsageText>
            {isUndefined(resetsOn)
              ? `${usedSummary} during your trial`
              : `${usedSummary}, resets ${resetsOn}`}
          </StyledUsageText>
        </StyledUsage>
      </Card.Root>
    </Section.Root>
  );
};
