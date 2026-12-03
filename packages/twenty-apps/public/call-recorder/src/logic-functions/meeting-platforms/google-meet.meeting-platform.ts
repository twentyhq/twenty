import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';

export const GOOGLE_MEET_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern: /https:\/\/meet\.google\.com\/[^\s"'<>\\]+/i,
};
