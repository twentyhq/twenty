import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useContext } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';
import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { UserContext } from '@/users/contexts/UserContext';
import { formatToHumanReadableTime } from '~/utils/format/formatDate';
import { formatRoundedDuration } from '~/utils/format/formatRoundedDuration';

const StyledEventCardCallContainer = styled.div`
  align-items: center;
  cursor: pointer;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledCallIcon = styled.div`
  align-items: center;
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.spacing[1]};
  color: ${themeCssVariables.font.color.secondary};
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

const StyledCallKind = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledCallDetails = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

type EventCardCallContentProps = {
  call: Call;
};

export const EventCardCallContent = ({ call }: EventCardCallContentProps) => {
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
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
  const details = [call.title, startedAtTime, duration]
    .filter(isNonEmptyString)
    .join(' · ');

  return (
    <StyledEventCardCallContainer
      onClick={() =>
        openRecordInSidePanel({
          recordId: call.id,
          objectNameSingular: StandardObjectNameSingular.Call,
        })
      }
    >
      <StyledCallIcon>
        <CallKindIcon size={theme.icon.size.md} />
      </StyledCallIcon>
      <StyledCallContent>
        <StyledCallKind>{label}</StyledCallKind>
        {isNonEmptyString(details) && (
          <StyledCallDetails>{details}</StyledCallDetails>
        )}
      </StyledCallContent>
    </StyledEventCardCallContainer>
  );
};
