import { GOOGLE_MEET_MEETING_PLATFORM } from 'src/logic-functions/meeting-platforms/google-meet.meeting-platform';
import { GOTO_MEETING_PLATFORM } from 'src/logic-functions/meeting-platforms/goto.meeting-platform';
import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';
import { MICROSOFT_TEAMS_MEETING_PLATFORM } from 'src/logic-functions/meeting-platforms/microsoft-teams.meeting-platform';
import { WEBEX_MEETING_PLATFORM } from 'src/logic-functions/meeting-platforms/webex.meeting-platform';
import { ZOOM_MEETING_PLATFORM } from 'src/logic-functions/meeting-platforms/zoom.meeting-platform';

export const MEETING_PLATFORMS: readonly MeetingPlatform[] = [
  ZOOM_MEETING_PLATFORM,
  GOOGLE_MEET_MEETING_PLATFORM,
  MICROSOFT_TEAMS_MEETING_PLATFORM,
  WEBEX_MEETING_PLATFORM,
  GOTO_MEETING_PLATFORM,
];
