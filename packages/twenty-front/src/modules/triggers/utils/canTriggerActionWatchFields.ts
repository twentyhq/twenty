import { isDefined } from 'twenty-shared/utils';

import { TRIGGER_ACTIONS_WITH_WATCHED_FIELDS } from '@/triggers/constants/TriggerActionsWithWatchedFields';

export const canTriggerActionWatchFields = (
  action: string | null | undefined,
): boolean =>
  !isDefined(action) || TRIGGER_ACTIONS_WITH_WATCHED_FIELDS.includes(action);
