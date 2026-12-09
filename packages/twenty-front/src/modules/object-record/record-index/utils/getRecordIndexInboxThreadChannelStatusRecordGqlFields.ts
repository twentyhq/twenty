import { AI_CHAT_THREAD_CHANNEL_STATUS_RECORD_GQL_FIELDS } from '@/ai-chat/threads/constants/AiChatThreadChannelStatusRecordGqlFields';
import {
  StandardObjectNameSingular,
  type RecordGqlFields,
} from 'twenty-shared/types';

export const getRecordIndexInboxThreadChannelStatusRecordGqlFields = (
  objectNameSingular: string,
): RecordGqlFields => {
  if (objectNameSingular !== StandardObjectNameSingular.AgentChatThread) {
    return {};
  }

  return AI_CHAT_THREAD_CHANNEL_STATUS_RECORD_GQL_FIELDS;
};
