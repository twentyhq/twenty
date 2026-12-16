import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

export type InboxPreparedMemberMessage = {
  id?: string;
  text: string;
  parts: ExtendedUIMessagePart[];
};
