import { type InboxThreadListSource } from '@/inbox/types/InboxThreadListSource';

export const getInboxThreadListSourceKey = (source: InboxThreadListSource) =>
  source.type;
