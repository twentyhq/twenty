import { CalendarEventCallRecorderAvatar } from '@/activities/calendar/components/CalendarEventCallRecorderAvatar';
import { type CalendarEventCallRecording } from '@/activities/calendar/types/CalendarEventCallRecording';
import { type AvatarGroupParticipant } from '@/activities/calendar/types/AvatarGroupParticipant';
import { isTimelineCalendarEventParticipant } from '@/activities/calendar/types/guards/IsTimelineCalendarEventParticipant';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { AvatarGroup } from 'twenty-ui/components/data-display';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { type TimelineCalendarEventParticipant } from '~/generated/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type AvatarGroupEntry = Omit<TimelineCalendarEventParticipant, 'handle'>;

type CalendarEventParticipantsAvatarGroupProps = {
  participants: AvatarGroupParticipant[] | TimelineCalendarEventParticipant[];
  callRecordings?: CalendarEventCallRecording[];
};

export const CalendarEventParticipantsAvatarGroup = ({
  participants,
  callRecordings = [],
}: CalendarEventParticipantsAvatarGroupProps) => {
  const timelineParticipants: AvatarGroupEntry[] = participants.map(
    (participant) => {
      if (isTimelineCalendarEventParticipant(participant)) {
        return participant;
      }
      return {
        personId: participant.person?.id ?? null,
        workspaceMemberId: participant.workspaceMember?.id ?? null,
        firstName:
          participant.person?.name?.firstName ||
          participant.workspaceMember?.name.firstName ||
          '',
        lastName:
          participant.person?.name?.lastName ||
          participant.workspaceMember?.name.lastName ||
          '',
        displayName:
          participant.person?.name?.firstName ||
          participant.person?.name?.lastName ||
          participant.workspaceMember?.name.firstName ||
          participant.workspaceMember?.name.lastName ||
          participant.displayName ||
          participant.handle ||
          '',
        avatarUrl:
          participant.person?.avatarUrl ||
          participant.workspaceMember?.avatarUrl ||
          '',
      };
    },
  );

  return (
    <AvatarGroup
      avatars={[
        ...callRecordings.map((callRecording) => (
          <CalendarEventCallRecorderAvatar
            key={callRecording.id}
            applicationId={callRecording.applicationId}
            status={callRecording.status}
          />
        )),
        ...timelineParticipants.map((participant) => {
          const participantName =
            isNonEmptyString(participant.firstName) &&
            isNonEmptyString(participant.lastName)
              ? `${participant.firstName} ${participant.lastName}`
              : participant.displayName;

          return (
            <Avatar
              key={[participant.workspaceMemberId, participant.displayName]
                .filter(isDefined)
                .join('-')}
              src={getAbsoluteImageUrl(participant.avatarUrl)}
              name={participantName}
              imageProps={{ alt: participantName }}
              colorSeed={
                participant.workspaceMemberId || participant.personId || ''
              }
              shape="circle"
            />
          );
        }),
      ]}
    />
  );
};
