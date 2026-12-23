import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';
import { EventRowItem } from '@/activities/timeline-activities/rows/components/EventRowItem';
import { type TimelineActivityRowActionProps } from '@/activities/timeline-activities/rows/components/TimelineActivityRenderer';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';

const StyledCallTitle = styled.div`
  color: ${themeCssVariables.font.color.primary};
  min-width: 0;
`;

type EventRowCallActionProps = TimelineActivityRowActionProps;

export const EventRowCallAction = ({
  linkedRecordId,
  linkedRecordName,
}: EventRowCallActionProps) => {
  const recordStore = useAtomFamilyStateValue(
    recordStoreFamilyState,
    linkedRecordId,
  );

  const { rowAction } = getCallKind({
    direction: recordStore?.direction ?? null,
    status: recordStore?.status ?? null,
  });

  return (
    <>
      <EventRowItem variant="action">{rowAction}</EventRowItem>
      {isNonEmptyString(linkedRecordName) && (
        <StyledCallTitle>
          <OverflowingTextWithTooltip text={linkedRecordName} />
        </StyledCallTitle>
      )}
    </>
  );
};
