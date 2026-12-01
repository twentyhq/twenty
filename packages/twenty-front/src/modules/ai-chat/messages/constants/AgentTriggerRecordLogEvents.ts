import { doNotTranslate } from 'twenty-shared/i18n';

export const AGENT_TRIGGER_RECORD_LOG_EVENTS: Partial<Record<string, string>> =
  doNotTranslate({
    created: 'Object Record Created',
    updated: 'Object Record Updated',
    upserted: 'Object Record Upserted',
    deleted: 'Object Record Deleted',
    restored: 'Object Record Restored',
    destroyed: 'Object Record Destroyed',
  });
