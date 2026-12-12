import { isDefined } from 'twenty-shared/utils';

import { type TimelineThreadChannelDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread-channel.dto';
import { type TimelineThreadDTO } from 'src/engine/core-modules/messaging/dtos/timeline-thread.dto';
import { extractParticipantSummary } from 'src/engine/core-modules/messaging/utils/extract-participant-summary.util';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

export const formatThreads = (
  threads: Omit<
    TimelineThreadDTO,
    | 'firstParticipant'
    | 'lastTwoParticipants'
    | 'participantCount'
    | 'read'
    | 'channel'
  >[],
  threadParticipantsByThreadId: {
    [key: string]: MessageParticipantWorkspaceEntity[];
  },
  threadChannelByThreadId: Record<string, TimelineThreadChannelDTO>,
): TimelineThreadDTO[] => {
  return threads
    .filter((thread) => isDefined(threadParticipantsByThreadId[thread.id]))
    .map((thread) => ({
      ...thread,
      ...extractParticipantSummary(threadParticipantsByThreadId[thread.id]),
      channel: threadChannelByThreadId[thread.id] ?? null,
      read: true,
    }));
};
