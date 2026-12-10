import { type MeetingPlatform } from 'src/logic-functions/meeting-platforms/meeting-platform.type';

export const GOTO_MEETING_PLATFORM: MeetingPlatform = {
  joinUrlPattern:
    /https:\/\/(?:[\w-]+\.)*(?:gotomeeting\.com\/join|gotomeet\.me)\/[^\s"'<>\\]+/i,
};
