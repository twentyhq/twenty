export type ConversationTriggerRecordEvent = {
  objectName: string;
  action: 'created' | 'updated' | 'deleted';
  updatedFields?: string[];
  condition?: string;
};
