import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { APPLY_MEETING_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  applyMeetingInteractions,
  type CalendarEventParticipantLink,
} from 'src/utils/apply-meeting-interactions';
import { scheduleMeetings } from 'src/utils/schedule-meetings';

const handler = async ({
  links,
}: {
  links: CalendarEventParticipantLink[];
}): Promise<void> => {
  console.log('apply-meeting-interactions started', {
    linkCount: links.length,
  });

  const upcomingMeetingStartsAts = await applyMeetingInteractions(
    new CoreApiClient(),
    links,
  );

  await scheduleMeetings(upcomingMeetingStartsAts);
};

export default defineLogicFunction({
  universalIdentifier:
    APPLY_MEETING_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'apply-meeting-interactions',
  description:
    "Updates people's last-contacted fields, and the last contact on their companies and opportunities, for one batch of calendar event participants, and schedules the meetings that have not started yet. Enqueued with a limiter when participants are linked to a person.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  handler,
});
