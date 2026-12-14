import {
  CalendarChannelVisibility,
  MessageChannelVisibility,
} from 'twenty-shared/types';

export type APIsOAuthState = {
  transientToken: string;
  workspaceId: string;
  browserNonce: string;
  redirectLocation?: string;
  calendarVisibility?: CalendarChannelVisibility;
  messageVisibility?: MessageChannelVisibility;
  skipMessageChannelConfiguration?: boolean;
};
