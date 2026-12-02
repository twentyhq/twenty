import { type NormalizedConferenceLink } from 'src/logic-functions/meeting-platforms/normalized-conference-link.type';

export type MeetingPlatform = {
  joinUrlPattern: RegExp;
  identifyMeeting?: (meeting: {
    conferenceLink: NormalizedConferenceLink;
    description: string | undefined;
  }) => string | undefined;
};
