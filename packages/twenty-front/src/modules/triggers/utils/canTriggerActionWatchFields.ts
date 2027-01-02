import { TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const canTriggerActionWatchFields = (
  action: string | null | undefined,
): boolean =>
  !isDefined(action) ||
  TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS.includes(action);
