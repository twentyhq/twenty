import styled from '@emotion/styled';
import { isUndefined } from '@sniptt/guards';
import { useTranslate } from 'twenty-sdk/front-component';
import { Section } from 'twenty-ui/components/layout';
import { IconInfoCircle, IconVideo } from 'twenty-ui/icon';
import { ProgressBar } from 'twenty-ui/primitives/feedback';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type FreeCallRecordingUsage } from 'src/front-components/types/free-call-recording-usage.type';
import { formatFreeCallRecordingMinutes } from 'src/front-components/utils/format-free-call-recording-minutes.util';
import { formatFreeCallRecordingResetDate } from 'src/front-components/utils/format-free-call-recording-reset-date.util';

const StyledAllowanceHeading = styled.div`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
`;

const StyledAllowance = styled.div`
  align-items: baseline;
  display: flex;
  gap: ${() => themeCssVariables.spacing[1]};
`;

const StyledAllowanceAmount = styled.span`
  color: ${() => themeCssVariables.font.color.primary};
  font-size: ${() => themeCssVariables.font.size.md};
  font-weight: ${() => themeCssVariables.font.weight.medium};
  white-space: nowrap;
`;

const StyledAllowancePeriod = styled.span`
  color: ${() => themeCssVariables.font.color.light};
  font-size: ${() => themeCssVariables.font.size.md};
  font-weight: ${() => themeCssVariables.font.weight.regular};
  white-space: nowrap;
`;

const StyledUsage = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[3]};
`;

const StyledUsageFooter = styled.div`
  align-items: center;
  color: ${() => themeCssVariables.font.color.tertiary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${() => themeCssVariables.font.size.sm};
  gap: ${() => themeCssVariables.spacing[2]};
  justify-content: space-between;
`;

const StyledUsageNote = styled.div`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[1]};
`;

const StyledUsageMetrics = styled.div`
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
  white-space: nowrap;
`;

type FreeCallRecordingSectionProps = {
  usage: FreeCallRecordingUsage;
};

export const FreeCallRecordingSection = ({
  usage,
}: FreeCallRecordingSectionProps) => {
  const theme = useTheme();
  const { t, locale } = useTranslate();
  const remainingPercentage = Math.round(
    ((usage.freeMinutes - usage.usedMinutes) / usage.freeMinutes) * 100,
  );

  return (
    <Section.Root>
      <Section.Header
        title={t('Free call recording')}
        description={t(
          'Included with your plan and shared by the whole workspace. Recording beyond it uses credits.',
        )}
      />
      <Card.Root fullWidth>
        <Card.Header>
          <StyledAllowanceHeading>
            <IconVideo size={theme.icon.size.md} color={theme.color.green9} />
            <StyledAllowance>
              <StyledAllowanceAmount>
                {t('{duration} free', {
                  duration: formatFreeCallRecordingMinutes(usage.freeMinutes),
                })}
              </StyledAllowanceAmount>
              <StyledAllowancePeriod>
                {isUndefined(usage.resetsAt)
                  ? t('during your trial')
                  : t('/month')}
              </StyledAllowancePeriod>
            </StyledAllowance>
          </StyledAllowanceHeading>
        </Card.Header>
        <Card.Content>
          <StyledUsage>
            <ProgressBar
              value={remainingPercentage}
              aria-label={t('Free call recording time left')}
              backgroundColor={themeCssVariables.background.tertiary}
              barColor={themeCssVariables.color.green9}
              withBorderRadius
            />
            <StyledUsageFooter>
              <StyledUsageNote>
                <IconInfoCircle size={theme.icon.size.sm} />
                {isUndefined(usage.resetsAt)
                  ? t('Available until your trial ends')
                  : t('Resets on {date}', {
                      date: formatFreeCallRecordingResetDate({
                        resetsAt: usage.resetsAt,
                        locale,
                      }),
                    })}
              </StyledUsageNote>
              <StyledUsageMetrics>
                <span>
                  {t('{duration} used', {
                    duration: formatFreeCallRecordingMinutes(usage.usedMinutes),
                  })}
                </span>
                <span>·</span>
                <span>
                  {t('{percentage}% left', { percentage: remainingPercentage })}
                </span>
              </StyledUsageMetrics>
            </StyledUsageFooter>
          </StyledUsage>
        </Card.Content>
      </Card.Root>
    </Section.Root>
  );
};
