import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import {
  MEETING_HORIZON_CRON_PATTERN,
  MEETING_HORIZON_CRON_SPREAD_MS,
} from 'src/constants/meeting-schedule';
import { MEETING_HORIZON_REACHED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { scheduleUpcomingPersonMeetings } from 'src/utils/schedule-meetings';

const handler = async (): Promise<void> => {
  console.log('on-meeting-horizon-reached started');

  await scheduleUpcomingPersonMeetings(new CoreApiClient());
};

export default defineLogicFunction({
  universalIdentifier:
    MEETING_HORIZON_REACHED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-meeting-horizon-reached',
  description:
    'Schedules the meetings that came within reach of a delayed job. Runs once a day, at a minute that differs from one workspace to the next.',
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  cronTriggerSettings: {
    pattern: MEETING_HORIZON_CRON_PATTERN,
    spreadMs: MEETING_HORIZON_CRON_SPREAD_MS,
  },
  handler,
});
