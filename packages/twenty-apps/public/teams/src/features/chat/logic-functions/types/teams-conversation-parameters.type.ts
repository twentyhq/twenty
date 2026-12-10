import { type TeamsActivity } from 'src/features/chat/logic-functions/types/teams-activity.type';

export type TeamsConversationParameters = {
  isGroup: boolean;
  tenantId: string;
  channelData: {
    channel: { id: string };
    tenant: { id: string };
  };
  activity: TeamsActivity;
};
