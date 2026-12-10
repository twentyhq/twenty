import { RecordCalendarCardDraggableContainer } from '@/object-record/record-calendar/record-calendar-card/components/RecordCalendarCardDraggableContainer';
import { RECORD_CALENDAR_VISIBLE_RECORD_LIMIT } from '@/object-record/record-calendar/constants/RecordCalendarVisibleRecordLimit';
import { calendarDayRecordIdsComponentFamilySelector } from '@/object-record/record-calendar/states/selectors/calendarDayRecordsComponentFamilySelector';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { styled } from '@linaria/react';
import { pointerIntersection } from '@dnd-kit/collision';
import { useDroppable } from '@dnd-kit/react';
import { Fragment, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { isPlainDateInWeekend, isSamePlainDate } from 'twenty-shared/utils';
import { RecordCalendarAddNew } from '@/object-record/record-calendar/components/RecordCalendarAddNew';
import { RECORD_CALENDAR_CARD_DND_TYPE } from '@/object-record/record-calendar/constants/RecordCalendarCardDndType';
import { RECORD_CALENDAR_DAY_COLLISION_PRIORITY } from '@/object-record/record-calendar/constants/RecordCalendarDayCollisionPriority';
import { DragDropItemDropTarget } from '@/ui/utilities/drag-and-drop/components/DragDropItemDropTarget';
import { recordCalendarDayToFetchMoreComponentState } from '@/object-record/record-calendar/states/recordCalendarDayToFetchMoreComponentState';
import { recordCalendarRecordCountByDayComponentState } from '@/object-record/record-calendar/states/recordCalendarRecordCountByDayComponentState';
import { getRecordCalendarDayRemainingRecordCount } from '@/object-record/record-calendar/utils/getRecordCalendarDayRemainingRecordCount';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { IconChevronDown, IconChevronUp } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div<{
  isOtherMonth: boolean;
  isDayOfWeekend: boolean;
}>`
  background: ${({ isOtherMonth, isDayOfWeekend }) =>
    isOtherMonth || isDayOfWeekend
      ? themeCssVariables.background.secondary
      : themeCssVariables.background.primary};
  color: ${({ isOtherMonth }) =>
    isOtherMonth
      ? themeCssVariables.font.color.light
      : themeCssVariables.font.color.primary};
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 122px;
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]};

  &:not(:last-child) {
    border-right: 1px solid ${themeCssVariables.border.color.light};
  }
`;

const StyledDayHeader = styled.div`
  align-items: center;
  display: flex;
  flex-direction: row;
  height: 24px;
  justify-content: space-between;
  margin-left: none;
  width: 100%;
`;

const StyledDayHeaderDayContainer = styled.div`
  display: flex;
  margin-left: auto;
  padding: ${themeCssVariables.spacing['0.5']}
    ${themeCssVariables.spacing['0.5']};
`;

const StyledDayHeaderDay = styled.span<{ isToday: boolean }>`
  align-items: center;
  background: ${({ isToday }) =>
    isToday ? themeCssVariables.accent.accent9 : 'transparent'};
  border-radius: ${({ isToday }) => (isToday ? '4px' : '0')};
  color: ${({ isToday }) =>
    isToday
      ? themeCssVariables.font.color.inverted
      : themeCssVariables.font.color.primary};
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${({ isToday }) =>
    isToday ? themeCssVariables.font.weight.medium : 'normal'};
  justify-content: center;
  line-height: 140%;
  width: 20px;
`;

const StyledCardsContainer = styled.div<{ isDraggedOver?: boolean }>`
  background: ${({ isDraggedOver }) =>
    isDraggedOver
      ? themeCssVariables.background.transparent.lighter
      : 'transparent'};
  border: ${({ isDraggedOver }) =>
    isDraggedOver
      ? `1px dashed ${themeCssVariables.border.color.medium}`
      : 'none'};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 60px;
  transition: background-color 0.1s ease;
`;

const StyledOverflowButtonsContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
`;

type RecordCalendarGridDayProps = {
  day: Temporal.PlainDate;
  isOtherMonth: boolean;
};

export const RecordCalendarGridDay = ({
  day,
  isOtherMonth,
}: RecordCalendarGridDayProps) => {
  const { t } = useLingui();
  const { userTimezone } = useUserTimezone();

  const dayKey = day.toString();

  const recordIds = useAtomComponentFamilySelectorValue(
    calendarDayRecordIdsComponentFamilySelector,
    {
      day: day,
      timeZone: userTimezone,
    },
  );

  const todayInUserTimeZone =
    Temporal.Now.zonedDateTimeISO(userTimezone).toPlainDate();

  const [hovered, setHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const isToday = isSamePlainDate(day, todayInUserTimeZone);

  const isDayOfWeekend = isPlainDateInWeekend(day);

  const { isDropTarget, ref: dropRef } = useDroppable({
    id: dayKey,
    collisionPriority: RECORD_CALENDAR_DAY_COLLISION_PRIORITY,
    collisionDetector: pointerIntersection,
    type: RECORD_CALENDAR_CARD_DND_TYPE,
    accept: RECORD_CALENDAR_CARD_DND_TYPE,
  });

  const recordCalendarRecordCountByDay = useAtomComponentStateValue(
    recordCalendarRecordCountByDayComponentState,
  );

  const setRecordCalendarDayToFetchMore = useSetAtomComponentState(
    recordCalendarDayToFetchMoreComponentState,
  );

  const remainingRecordCount = getRecordCalendarDayRemainingRecordCount({
    totalCount: recordCalendarRecordCountByDay[dayKey],
    loadedRecordCount: recordIds.length,
    isExpanded,
  });

  const handleMoreClick = () => {
    if (isExpanded) {
      setRecordCalendarDayToFetchMore(dayKey);
      return;
    }

    setIsExpanded(true);
  };

  const visibleRecordIds = isExpanded
    ? recordIds
    : recordIds.slice(0, RECORD_CALENDAR_VISIBLE_RECORD_LIMIT);

  return (
    <StyledContainer
      ref={dropRef}
      isOtherMonth={isOtherMonth}
      isDayOfWeekend={isDayOfWeekend}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <StyledDayHeader>
        {hovered && <RecordCalendarAddNew cardDate={day} />}
        <StyledDayHeaderDayContainer>
          <StyledDayHeaderDay isToday={isToday}>{day.day}</StyledDayHeaderDay>
        </StyledDayHeaderDayContainer>
      </StyledDayHeader>
      <StyledCardsContainer isDraggedOver={isDropTarget}>
        {visibleRecordIds.map((recordId, index) => (
          <Fragment key={`${recordId}-${dayKey}`}>
            <DragDropItemDropTarget
              index={index}
              droppableId={dayKey}
              orientation="horizontal"
              compact
            />
            <RecordCalendarCardDraggableContainer
              calendarDay={dayKey}
              recordId={recordId}
              index={index}
            />
          </Fragment>
        ))}
        <DragDropItemDropTarget
          index={visibleRecordIds.length}
          droppableId={dayKey}
          orientation="horizontal"
          compact
        />
        {(remainingRecordCount > 0 || isExpanded) && (
          <StyledOverflowButtonsContainer>
            {remainingRecordCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                color="neutral"
                startIcon={<IconChevronDown />}
                aria-expanded={isExpanded}
                onClick={handleMoreClick}
              >
                {t`${remainingRecordCount} more`}
              </Button>
            )}
            {isExpanded && (
              <Button
                size="sm"
                variant="ghost"
                color="neutral"
                startIcon={<IconChevronUp />}
                onClick={() => setIsExpanded(false)}
              >
                {t`Show less`}
              </Button>
            )}
          </StyledOverflowButtonsContainer>
        )}
      </StyledCardsContainer>
    </StyledContainer>
  );
};
