import { RECORD_CALENDAR_VISIBLE_RECORD_LIMIT } from '@/object-record/record-calendar/constants/RecordCalendarVisibleRecordLimit';
import { useRecordCalendarGroupByRecords } from '@/object-record/record-calendar/hooks/useRecordCalendarGroupByRecords';
import { recordCalendarSelectedDateComponentState } from '@/object-record/record-calendar/states/recordCalendarSelectedDateComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { type Temporal } from 'temporal-polyfill';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronDown, IconChevronUp } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

const StyledContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
`;

type RecordCalendarGridDayOverflowProps = {
  day: Temporal.PlainDate;
  loadedRecordCount: number;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
};

export const RecordCalendarGridDayOverflow = ({
  day,
  loadedRecordCount,
  isExpanded,
  onExpandedChange,
}: RecordCalendarGridDayOverflowProps) => {
  const { t } = useLingui();
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  const recordCalendarSelectedDate = useAtomComponentStateValue(
    recordCalendarSelectedDateComponentState,
  );

  const { groupByResults, fetchMoreRecords } = useRecordCalendarGroupByRecords(
    recordCalendarSelectedDate,
    'cache-first',
  );

  const dayGroup = groupByResults?.find(
    (group) => group.groupByDimensionValues?.[0] === day.toString(),
  );

  const dayRecordCount = Math.max(dayGroup?.totalCount ?? 0, loadedRecordCount);

  const remainingCount =
    dayRecordCount -
    (isExpanded ? loadedRecordCount : RECORD_CALENDAR_VISIBLE_RECORD_LIMIT);

  const handleMoreClick = async () => {
    if (!isExpanded) {
      onExpandedChange(true);
      return;
    }

    if (!isDefined(dayGroup)) {
      return;
    }

    setIsFetchingMore(true);
    await fetchMoreRecords(dayGroup.edges.length);
    setIsFetchingMore(false);
  };

  return (
    <StyledContainer>
      {remainingCount > 0 && (
        <Button
          size="sm"
          variant="ghost"
          color="neutral"
          startIcon={<IconChevronDown />}
          aria-expanded={isExpanded}
          disabled={isFetchingMore}
          onClick={handleMoreClick}
        >
          {t`${remainingCount} more`}
        </Button>
      )}
      {isExpanded && (
        <Button
          size="sm"
          variant="ghost"
          color="neutral"
          startIcon={<IconChevronUp />}
          onClick={() => onExpandedChange(false)}
        >
          {t`Show less`}
        </Button>
      )}
    </StyledContainer>
  );
};
