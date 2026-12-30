import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useContext } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { type ThemeColor, themeCssVariables, useTheme } from 'twenty-ui/theme';

import { CalendarEventParticipantsAvatarGroup } from '@/activities/calendar/components/CalendarEventParticipantsAvatarGroup';
import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';
import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';
import { getUnsavedExternalParticipantHandles } from '@/activities/timeline-activities/rows/call/utils/getUnsavedExternalParticipantHandles';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { UserContext } from '@/users/contexts/UserContext';
import { formatToHumanReadableTime } from '~/utils/format/formatDate';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const StyledEventCardCallContainer = styled.div`
  align-items: center;
  cursor: pointer;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: -2px;
  }
`;

const StyledCallIcon = styled.div<{ statusColor: ThemeColor }>`
  align-items: center;
  background: ${({ statusColor }) =>
    themeCssVariables.tag.background[statusColor]};
  border-radius: ${themeCssVariables.spacing[1]};
  color: ${({ statusColor }) => themeCssVariables.tag.text[statusColor]};
  display: flex;
  justify-content: center;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledCallContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  overflow: hidden;
  width: 100%;
`;

const StyledCallTop = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
`;

const StyledCallKind = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledCallDetails = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
`;

type EventCardCallContentProps = {
  call: Call;
  statusColor: ThemeColor;
};

export const EventCardCallContent = ({
  call,
  statusColor,
}: EventCardCallContentProps) => {
  const { openRecordShowPage } = useOpenRecordShowPage();
  const { timeZone } = useContext(UserContext);
  const theme = useTheme();
  const { getIcon } = useIcons();

  const { label, iconName } = getCallKind(call);
  const CallKindIcon = getIcon(iconName);

  const startedAtTime = isDefined(call.startedAt)
    ? formatToHumanReadableTime(call.startedAt, timeZone)
    : null;
  const duration =
    isDefined(call.answeredAt) && isDefined(call.endedAt)
      ? formatRoundedDuration(
          new Date(call.endedAt).getTime() -
            new Date(call.answeredAt).getTime(),
        )
      : null;
  const callParticipants = call.callParticipants ?? [];

  const details = [
    call.title,
    ...getUnsavedExternalParticipantHandles(call),
    startedAtTime,
    duration,
  ]
    .filter(isNonEmptyString)
    .join(' · ');

  const handleOpen = () =>
    openRecordShowPage({
      recordId: call.id,
      objectNameSingular: StandardObjectNameSingular.Call,
      shouldOpenBesideCurrentPage: true,
    });

  const handleKeyDown = (keyboardEvent: KeyboardEvent<HTMLDivElement>) => {
    if (keyboardEvent.key !== 'Enter' && keyboardEvent.key !== ' ') {
      return;
    }

    keyboardEvent.preventDefault();

    if (keyboardEvent.repeat) {
      return;
    }

    handleOpen();
  };

  return (
    <StyledEventCardCallContainer
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
    >
      <StyledCallIcon statusColor={statusColor}>
        <CallKindIcon size={theme.icon.size.md} />
      </StyledCallIcon>
      <StyledCallContent>
        <StyledCallTop>
          <StyledCallKind>{label}</StyledCallKind>
          {isNonEmptyArray(callParticipants) && (
            <CalendarEventParticipantsAvatarGroup
              participants={callParticipants}
            />
          )}
        </StyledCallTop>
        {isNonEmptyString(details) && (
          <StyledCallDetails>
            <OverflowingTextWithTooltip text={details} />
          </StyledCallDetails>
        )}
      </StyledCallContent>
    </StyledEventCardCallContainer>
  );
};
