import { DATABASE_EVENT_ACTIONS_READING_BEFORE_SNAPSHOT } from '@/constants/DatabaseEventActionsReadingBeforeSnapshot';
import { DATABASE_EVENT_ACTIONS_WITH_PREVIOUS_RECORD } from '@/constants/DatabaseEventActionsWithPreviousRecord';
import { type ObjectRecordEvent } from '@/database-events/object-record-event.event';
import { type ValidationRuleDatabaseEventAction } from '@/types/ValidationRuleDatabaseEventAction';

type ValidationRuleRecords = {
  record: Record<string, unknown>;
  previousRecord?: Record<string, unknown>;
};

// A deleted record is read as it was before the deletion, with nothing previous to it
export const getValidationRuleRecordsFromDatabaseEvent = ({
  event,
  action,
}: {
  event: ObjectRecordEvent;
  action: ValidationRuleDatabaseEventAction;
}): ValidationRuleRecords => {
  const { before, after } = event.properties as {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  };

  if (DATABASE_EVENT_ACTIONS_READING_BEFORE_SNAPSHOT.includes(action)) {
    return { record: before ?? {} };
  }

  return {
    record: after ?? {},
    ...(DATABASE_EVENT_ACTIONS_WITH_PREVIOUS_RECORD.includes(action) && {
      previousRecord: before,
    }),
  };
};
