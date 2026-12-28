import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { InputHint } from '@/ui/input/components/internal/InputHint/InputHint';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { calculateNextExecutionsForMinuteInterval } from '~/utils/cron-to-human/utils/calculateNextExecutionsForMinuteInterval';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';
import { normalizeCronExpression } from '~/utils/cron-to-human/utils/normalizeCronExpression';
import { getTriggerScheduleDescription } from '@/triggers/utils/getTriggerScheduleDescription';
import { styled } from '@linaria/react';
import { CronExpressionParser } from 'cron-parser';
import { themeCssVariables } from 'twenty-ui/theme';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { formatDateTimeString } from '@/object-record/record-field/ui/utils/formatDateTimeString';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useLingui } from '@lingui/react/macro';

const getNextExecutions = (
  cronExpression: string,
  triggerSchedule: TriggerSchedule,
): Date[] => {
  try {
    const normalized = normalizeCronExpression(cronExpression);

    /* For MINUTES type with interval > 30, calculate manually
     because cron's N pattern resets at hour boundaries and doesn't
     represent true continuous intervals for values > 30
     */
    if (
      triggerSchedule.type === 'MINUTES' &&
      triggerSchedule.schedule.minute > 30
    ) {
      return calculateNextExecutionsForMinuteInterval(
        triggerSchedule.schedule.minute,
      );
    }

    const interval = CronExpressionParser.parse(normalized, {
      tz: doNotTranslate('UTC'),
    });
    return interval.take(3).map((date) => date.toDate());
  } catch {
    return [];
  }
};

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  margin-top: ${themeCssVariables.spacing[2]};
`;

const StyledSection = styled.div`
  background-color: ${themeCssVariables.background.transparent.lighter};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};
`;

const StyledScheduleDescription = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledScheduleTitle = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledExecutionItem = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin-top: ${themeCssVariables.spacing[0.5]};
`;

type CronExpressionHelperProps = {
  triggerSchedule: TriggerSchedule;
  isVisible?: boolean;
  isScheduleVisible?: boolean;
  isUpcomingExecutionVisible?: boolean;
};

export const CronExpressionHelper = ({
  triggerSchedule,
  isVisible = true,
  isScheduleVisible = true,
  isUpcomingExecutionVisible = true,
}: CronExpressionHelperProps) => {
  const { t } = useLingui();
  const { timeZone, dateFormat, timeFormat } = useDateTimeFormat();
  const dateLocale = useAtomStateValue(dateLocaleState);

  if (!isVisible) {
    return null;
  }

  const cronExpression = convertScheduleToCronExpression(triggerSchedule);
  const customDescription = getTriggerScheduleDescription(
    triggerSchedule,
    dateLocale.localeCatalog,
  );

  if (!cronExpression) {
    return null;
  }

  let isValid = true;
  let errorMessage = '';

  try {
    const normalized = normalizeCronExpression(cronExpression);
    CronExpressionParser.parse(normalized);
  } catch (error) {
    isValid = false;
    errorMessage = error instanceof Error ? error.message : t`Unknown error`;
  }

  if (!isValid) {
    return (
      <StyledContainer>
        <InputHint danger>
          {errorMessage || t`Please check your cron expression syntax.`}
        </InputHint>
      </StyledContainer>
    );
  }

  const nextExecutions = getNextExecutions(cronExpression, triggerSchedule);

  return (
    <StyledContainer>
      {isScheduleVisible && (
        <StyledSection>
          <StyledScheduleTitle>{t`Schedule`}</StyledScheduleTitle>
          <StyledScheduleDescription>
            {customDescription}
          </StyledScheduleDescription>
        </StyledSection>
      )}
      {nextExecutions.length > 0 && isUpcomingExecutionVisible && (
        <StyledSection>
          <StyledScheduleTitle>{t`Upcoming execution time (${timeZone})`}</StyledScheduleTitle>
          {nextExecutions.slice(0, 3).map((execution, index) => (
            <StyledExecutionItem key={index}>
              {formatDateTimeString({
                value: execution.toISOString(),
                timeZone,
                dateFormat,
                timeFormat,
                localeCatalog: dateLocale.localeCatalog,
              })}
            </StyledExecutionItem>
          ))}
        </StyledSection>
      )}
    </StyledContainer>
  );
};
