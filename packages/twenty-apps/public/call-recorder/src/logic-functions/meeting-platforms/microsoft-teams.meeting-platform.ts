import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';

export const MICROSOFT_TEAMS_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern:
    /https:\/\/teams\.(?:microsoft|live)\.com\/(?:l\/meetup-join|meet)\/[^\s"'<>\\]+/i,
};
