import { type TeamsUserLinkSource } from 'src/features/chat/logic-functions/types/teams-user-link-source.type';

export type TeamsUserLinkRecord = {
  id: string;
  name: string;
  email: string | undefined;
  teamsUserAadObjectId: string | undefined;
  workspaceMemberId: string | undefined;
  workspaceMemberName: string;
  workspaceMemberEmail: string | undefined;
  source: TeamsUserLinkSource | undefined;
};
