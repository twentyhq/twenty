import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactElement, useContext } from 'react';
import {
  getValidTimeZoneOrUndefined,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { ApprovalCard, InlineBanner } from 'twenty-ui/components/feedback';
import { DatePicker } from 'twenty-ui/components/input';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { AiChatSchedulingSlots } from '@/ai-chat/tool-calls/components/AiChatSchedulingSlots';
import { type AiChatSchedulingAvailability } from '@/ai-chat/tool-calls/types/AiChatSchedulingAvailability';
import { type AiChatSchedulingSelection } from '@/ai-chat/tool-calls/types/AiChatSchedulingSelection';
import { type TimeFormat } from '@/localization/constants/TimeFormat';
import { detectTimeZone } from '@/localization/utils/detection/detectTimeZone';
import { getDatePickerWeekdayLabels } from '@/localization/utils/getDatePickerWeekdayLabels';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { formatDisplayList } from '~/utils/format/formatDisplayList';

const CALENDAR_WIDTH_PX = 268;
const STACKED_LAYOUT_WIDTH_PX = 560;

const StyledBody = styled.div`
  container-type: inline-size;
  margin: calc(-1 * ${themeCssVariables.spacing[2]});
  overflow: hidden;
`;

const StyledLayout = styled.div`
  display: flex;
  min-width: 0;

  @container (max-width: ${STACKED_LAYOUT_WIDTH_PX}px) {
    flex-direction: column;
  }
`;

const StyledCalendar = styled.div`
  border-right: 1px solid ${themeCssVariables.border.color.light};
  flex: 0 0 ${CALENDAR_WIDTH_PX}px;
  min-width: 0;

  @container (max-width: ${STACKED_LAYOUT_WIDTH_PX}px) {
    align-self: center;
    border-right: 0;
    flex-basis: auto;
    max-width: 100%;
    width: ${CALENDAR_WIDTH_PX}px;
  }
`;

const StyledReviewFields = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.light};
`;

const StyledNotice = styled.div`
  padding: ${themeCssVariables.spacing[2]};
`;

type AiChatTimePickerCardProps = {
  title: string;
  hint: string;
  date: string | null;
  onDateChange: (date: string) => void;
  viewedMonth: string;
  onViewedMonthChange: (month: string) => void;
  selectedSlotId: string | null;
  onSlotChange: (slotId: string | null) => void;
  availability: AiChatSchedulingAvailability;
  timeZone: string;
  locale: string;
  timeFormat: TimeFormat;
  weekStart: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  onSendInvite: (selection: AiChatSchedulingSelection) => void;
  onSkip: () => void;
  onRetry: () => void;
  isDateUnavailable?: (date: string) => boolean;
  uncheckedAttendees?: readonly string[];
  reviewFields?: ReactElement;
  disabled?: boolean;
  isSending?: boolean;
};

export const AiChatTimePickerCard = ({
  title,
  hint,
  date,
  onDateChange,
  viewedMonth,
  onViewedMonthChange,
  selectedSlotId,
  onSlotChange,
  availability,
  timeZone,
  locale,
  timeFormat,
  weekStart,
  onSendInvite,
  onSkip,
  onRetry,
  isDateUnavailable,
  uncheckedAttendees = [],
  reviewFields,
  disabled = false,
  isSending = false,
}: AiChatTimePickerCardProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { pager } = useContext(AiChatToolCallRequestStackContext);
  const resolvedTimeZone =
    getValidTimeZoneOrUndefined(timeZone) ?? detectTimeZone();
  const slots =
    availability.status === 'ready' && availability.date === date
      ? availability.slots
      : [];
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId);
  const areControlsDisabled = disabled || isSending;
  const canSend =
    isDefined(date) && isDefined(selectedSlot) && !areControlsDisabled;
  const uncheckedAttendeeList = formatDisplayList([...uncheckedAttendees]);

  const handleDateChange = (nextDate: string) => {
    onDateChange(nextDate);
    onSlotChange(null);
  };

  const handleSend = () => {
    if (!canSend || !isDefined(date) || !isDefined(selectedSlot)) {
      return;
    }

    onSendInvite({ date, slotId: selectedSlot.id, timeZone: resolvedTimeZone });
  };

  return (
    <ApprovalCard
      role="group"
      aria-label={title}
      icon={<IconCalendarEvent size={theme.icon.size.md} />}
      title={
        <OverflowingTextWithTooltip
          text={title}
          tooltipDelay={TooltipDelay.shortDelay}
          isTooltipMultiline
        />
      }
      contentVariant="plain"
      hint={hint}
      actions={
        <>
          {pager}
          <Button
            size="sm"
            variant="outline"
            disabled={areControlsDisabled}
            onClick={onSkip}
          >
            {t`Skip`}
          </Button>
          <Button
            size="sm"
            color="accent"
            variant="solid"
            disabled={!canSend}
            loading={isSending}
            onClick={handleSend}
          >
            {t`Send invite`}
          </Button>
        </>
      }
    >
      <StyledBody>
        <StyledLayout>
          <StyledCalendar>
            <DatePicker
              aria-label={t`Choose a date`}
              value={date}
              onValueChange={handleDateChange}
              viewedMonth={viewedMonth}
              onViewedMonthChange={onViewedMonthChange}
              weekStart={weekStart}
              locale={locale}
              weekdayLabels={getDatePickerWeekdayLabels(locale)}
              previousMonthLabel={t`Previous month`}
              nextMonthLabel={t`Next month`}
              monthLabel={t`Month`}
              yearLabel={t`Year`}
              isDateUnavailable={isDateUnavailable}
              disabled={areControlsDisabled}
            />
          </StyledCalendar>
          <AiChatSchedulingSlots
            availability={availability}
            date={date}
            slots={slots}
            selectedSlotId={selectedSlotId}
            onSlotChange={onSlotChange}
            onRetry={onRetry}
            timeZone={resolvedTimeZone}
            locale={locale}
            timeFormat={timeFormat}
            disabled={areControlsDisabled}
          />
        </StyledLayout>
        {isNonEmptyArray(uncheckedAttendees) && (
          <StyledNotice>
            <InlineBanner status="warning" layout="compact">
              {t`Availability was not checked for ${uncheckedAttendeeList}. You can still send an invite.`}
            </InlineBanner>
          </StyledNotice>
        )}
        {isDefined(reviewFields) && (
          <StyledReviewFields>{reviewFields}</StyledReviewFields>
        )}
      </StyledBody>
    </ApprovalCard>
  );
};
